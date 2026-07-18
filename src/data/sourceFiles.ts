import { AndroidFile } from '../types';

export const androidSourceFiles: AndroidFile[] = [
  {
    path: 'app/src/main/AndroidManifest.xml',
    name: 'AndroidManifest.xml',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Permission to send push notifications (needed on Android 13+) -->
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="SpendSnap"
        android:supportsRtl="true"
        android:theme="@style/Theme.SpendSnap"
        android:name=".SpendSnapApplication">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:theme="@style/Theme.SpendSnap">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Notification Listener Service Definition -->
        <service
            android:name=".service.SpendSnapNotificationListener"
            android:label="SpendSnap Notification Capture"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE"
            android:exported="true">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>

    </application>
</manifest>`
  },
  {
    path: 'app/service/SpendSnapNotificationListener.kt',
    name: 'SpendSnapNotificationListener.kt',
    language: 'kotlin',
    content: `package com.snap.spendsnap.service

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import com.snap.spendsnap.SpendSnapApplication
import com.snap.spendsnap.data.ExpenseEntity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.util.regex.Pattern

class SpendSnapNotificationListener : NotificationListenerService() {

    private val TAG = "SpendSnapListener"
    private val job = SupervisorJob()
    private val scope = CoroutineScope(Dispatchers.IO + job)

    // Whitelist payment apps and SMS clients
    private val WHITELISTED_PACKAGES = setOf(
        "com.google.android.apps.nbu.paisa.user", // Google Pay
        "com.phonepe.app",                        // PhonePe
        "net.one97.paytm",                        // Paytm
        "com.google.android.apps.messaging",       // SMS Messages
        "com.android.mms"                         // Alternate SMS client
    )

    // Regex compiles for currency patterns (extracts amount after ₹, Rs., Rs, INR)
    private val amountRegex = Pattern.compile(
        "(?:(?:Rs\\\\.?|INR|₹)\\\\s*([0-9,]+(?:\\\\.[0-9]{2})?))|([0-9,]+(?:\\\\.[0-9]{2})?\\\\s*(?:Rupees|INR|₹))",
        Pattern.CASE_INSENSITIVE
    )

    private val TRANSACTION_KEYWORDS = listOf(
        "debited", "credited", "paid", "sent", "received", "spent", "txn", "transaction", "transfer"
    )

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        super.onNotificationPosted(sbn)
        if (sbn == null) return

        val packageName = sbn.packageName
        val notification = sbn.notification ?: return

        // Ignore active group summary headers
        if ((notification.flags and Notification.FLAG_GROUP_SUMMARY) != 0) return

        val extras = notification.extras ?: return
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
        val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString() ?: ""
        val bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString() ?: ""

        val fullText = "$title $text $bigText"

        val isWhitelisted = WHITELISTED_PACKAGES.contains(packageName)
        if (!isWhitelisted && !containsPaymentKeywords(fullText)) return

        val amount = extractAmount(fullText) ?: return
        val merchant = extractMerchant(fullText, title, packageName)
        val paymentMethod = mapPackageToPaymentMethod(packageName, fullText)
        val timestamp = sbn.postTime

        scope.launch {
            val app = application as SpendSnapApplication
            val repository = app.repository

            // Deduplicate matching transactions within 60 seconds
            if (repository.isDuplicate(amount, merchant, timestamp, 60000L)) {
                Log.d(TAG, "Duplicate transaction detected. Skipping.")
                return@launch
            }

            val category = autoClassifyCategory(merchant)

            val expense = ExpenseEntity(
                amount = amount,
                merchant = merchant,
                category = category,
                paymentMethod = paymentMethod,
                date = timestamp,
                source = "NOTIFICATION",
                status = "UNCONFIRMED",
                rawNotificationText = "Package: $packageName\\\\nTitle: $title\\\\nText: $text"
            )

            repository.insertExpense(expense)
        }
    }

    private fun containsPaymentKeywords(text: String): Boolean {
        val lower = text.lowercase()
        val hasCurrency = lower.contains("₹") || lower.contains("rs") || lower.contains("inr")
        if (!hasCurrency) return false
        return TRANSACTION_KEYWORDS.any { lower.contains(it) }
    }

    private fun extractAmount(text: String): Double? {
        val matcher = amountRegex.matcher(text)
        if (matcher.find()) {
            val matchStr = matcher.group(1) ?: matcher.group(2) ?: matcher.group()
            val cleanStr = matchStr.replace(Regex("[^0-9.]"), "")
            return cleanStr.toDoubleOrNull()
        }
        return null
    }

    private fun extractMerchant(fullText: String, title: String, packageName: String): String {
        val toPatterns = listOf(
            Pattern.compile("to\\\\s+([A-Za-z0-9\\\\s&']{2,25})\\\\s*(?:via|from|on|using|ref|for|debited|spent)", Pattern.CASE_INSENSITIVE),
            Pattern.compile("paid\\\\s+([A-Za-z0-9\\\\s&']{2,25})", Pattern.CASE_INSENSITIVE),
            Pattern.compile("spent\\\\s+on\\\\s+([A-Za-z0-9\\\\s&']{2,25})", Pattern.CASE_INSENSITIVE),
            Pattern.compile("sent\\\\s+to\\\\s+([A-Za-z0-9\\\\s&']{2,25})", Pattern.CASE_INSENSITIVE)
        )

        for (pattern in toPatterns) {
            val matcher = pattern.matcher(fullText)
            if (matcher.find()) {
                val found = matcher.group(1)?.trim()
                if (!found.isNullOrBlank() && !found.lowercase().contains("rs")) {
                    return found
                }
            }
        }

        if (title.isNotBlank() && title != "SMS" && !title.lowercase().contains("pay")) {
            return title.trim()
        }

        return when (packageName) {
            "com.google.android.apps.nbu.paisa.user" -> "Google Pay Merchant"
            "com.phonepe.app" -> "PhonePe Payee"
            "net.one97.paytm" -> "Paytm Merchant"
            else -> "UPI Merchant"
        }
    }

    private fun mapPackageToPaymentMethod(packageName: String, text: String): String {
        val lowerText = text.lowercase()
        return when {
            packageName == "com.google.android.apps.nbu.paisa.user" || lowerText.contains("gpay") -> "Google Pay"
            packageName == "com.phonepe.app" || lowerText.contains("phonepe") -> "PhonePe"
            packageName == "net.one97.paytm" || lowerText.contains("paytm") -> "Paytm"
            lowerText.contains("upi") -> "UPI"
            packageName.contains("message") || packageName.contains("mms") -> "SMS Alert"
            else -> "Card/Wallet"
        }
    }

    private fun autoClassifyCategory(merchant: String): String {
        val name = merchant.lowercase()
        return when {
            name.contains("swiggy") || name.contains("zomato") || name.contains("food") || name.contains("restaurant") || name.contains("cafe") -> "FOOD"
            name.contains("uber") || name.contains("ola") || name.contains("rapido") || name.contains("travel") || name.contains("petrol") -> "TRAVEL"
            name.contains("amazon") || name.contains("flipkart") || name.contains("shopping") || name.contains("mart") || name.contains("store") -> "SHOPPING"
            name.contains("bill") || name.contains("recharge") || name.contains("electricity") || name.contains("jio") || name.contains("airtel") -> "BILLS"
            name.contains("netflix") || name.contains("prime") || name.contains("spotify") || name.contains("cinema") || name.contains("pvr") -> "ENTERTAINMENT"
            else -> "OTHER"
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        job.cancel()
    }
}`
  },
  {
    path: 'app/src/main/java/com/snap/spendsnap/ui/viewmodel/ExpenseViewModel.kt',
    name: 'ExpenseViewModel.kt',
    language: 'kotlin',
    content: `package com.snap.spendsnap.ui.viewmodel

import android.app.Application
import android.provider.Settings
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.snap.spendsnap.data.Category
import com.snap.spendsnap.data.ExpenseEntity
import com.snap.spendsnap.data.ExpenseRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.util.Calendar

class ExpenseViewModel(
    private val application: Application,
    private val repository: ExpenseRepository
) : AndroidViewModel(application) {

    val unconfirmedExpenses: StateFlow<List<ExpenseEntity>> = repository.unconfirmedExpenses
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000L), emptyList())

    val confirmedExpenses: StateFlow<List<ExpenseEntity>> = repository.confirmedExpenses
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000L), emptyList())

    private val _isNotificationListenerGranted = MutableStateFlow(false)
    val isNotificationListenerGranted: StateFlow<Boolean> = _isNotificationListenerGranted.asStateFlow()

    init {
        checkNotificationListenerPermission()
    }

    fun checkNotificationListenerPermission() {
        val context = application.applicationContext
        val enabledListeners = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners")
        val isGranted = enabledListeners?.contains(context.packageName) == true
        _isNotificationListenerGranted.value = isGranted
    }

    fun insertManualExpense(amount: Double, merchant: String, category: Category, note: String?, date: Long) {
        viewModelScope.launch {
            val expense = ExpenseEntity(
                amount = amount,
                merchant = merchant.trim().ifEmpty { "Manual Expense" },
                category = category.name,
                paymentMethod = "Manual",
                date = date,
                note = note?.trim()?.ifEmpty { null },
                source = "MANUAL",
                status = "CONFIRMED"
            )
            repository.insertExpense(expense)
        }
    }

    fun confirmExpense(expense: ExpenseEntity, updatedMerchant: String, updatedCategory: Category, updatedNote: String?, updatedAmount: Double) {
        viewModelScope.launch {
            val updated = expense.copy(
                merchant = updatedMerchant,
                category = updatedCategory.name,
                note = updatedNote,
                amount = updatedAmount,
                status = "CONFIRMED"
            )
            repository.updateExpense(updated)
        }
    }

    fun deleteExpense(expense: ExpenseEntity) {
        viewModelScope.launch {
            repository.deleteExpense(expense)
        }
    }
}`
  },
  {
    path: 'app/src/main/java/com/snap/spendsnap/data/ExpenseEntity.kt',
    name: 'ExpenseEntity.kt',
    language: 'kotlin',
    content: `package com.snap.spendsnap.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "expenses")
data class ExpenseEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0L,
    val amount: Double,
    val merchant: String,
    val category: String = "OTHER",
    val paymentMethod: String,
    val date: Long,
    val note: String? = null,
    val source: String, // "NOTIFICATION" or "MANUAL"
    val status: String, // "UNCONFIRMED" or "CONFIRMED"
    val rawNotificationText: String? = null
)`
  },
  {
    path: 'app/src/main/java/com/snap/spendsnap/data/ExpenseDao.kt',
    name: 'ExpenseDao.kt',
    language: 'kotlin',
    content: `package com.snap.spendsnap.data

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Dao
interface ExpenseDao {
    @Query("SELECT * FROM expenses ORDER BY date DESC")
    fun getAllExpensesFlow(): Flow<List<ExpenseEntity>>

    @Query("SELECT * FROM expenses WHERE status = 'UNCONFIRMED' ORDER BY date DESC")
    fun getUnconfirmedExpensesFlow(): Flow<List<ExpenseEntity>>

    @Query("SELECT * FROM expenses WHERE status = 'CONFIRMED' ORDER BY date DESC")
    fun getConfirmedExpensesFlow(): Flow<List<ExpenseEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertExpense(expense: ExpenseEntity): Long

    @Update
    suspend fun updateExpense(expense: ExpenseEntity)

    @Delete
    suspend fun deleteExpense(expense: ExpenseEntity)

    @Query("SELECT * FROM expenses WHERE amount = :amount AND merchant = :merchant AND date >= :since LIMIT 1")
    suspend fun findDuplicateExpense(amount: Double, merchant: String, since: Long): ExpenseEntity?
}`
  },
  {
    path: 'app/src/main/java/com/snap/spendsnap/MainActivity.kt',
    name: 'MainActivity.kt',
    language: 'kotlin',
    content: `package com.snap.spendsnap

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import com.snap.spendsnap.ui.screens.OnboardingScreen
import com.snap.spendsnap.ui.theme.SpendSnapTheme
import com.snap.spendsnap.ui.viewmodel.ExpenseViewModel
import com.snap.spendsnap.ui.components.ManualEntrySheet

class MainActivity : ComponentActivity() {

    private val viewModel: ExpenseViewModel by viewModels {
        val app = application as SpendSnapApplication
        ExpenseViewModel.Factory(app, app.repository)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            SpendSnapTheme {
                var showManualSheet by remember { mutableStateOf(false) }
                val isPermissionGranted by viewModel.isNotificationListenerGranted.collectAsState()
                var userSkippedPermission by remember { mutableStateOf(false) }

                Surface(modifier = Modifier.fillMaxSize()) {
                    if (!isPermissionGranted && !userSkippedPermission) {
                        OnboardingScreen(
                            onGrantSuccess = { viewModel.checkNotificationListenerPermission() },
                            onSkip = { userSkippedPermission = true }
                        )
                    } else {
                        MainContainer(
                            viewModel = viewModel,
                            onAddExpenseClick = { showManualSheet = true }
                        )

                        if (showManualSheet) {
                            ManualEntrySheet(
                                onDismiss = { showManualSheet = false },
                                onSave = { amount, merchant, category, note, date ->
                                    viewModel.insertManualExpense(amount, merchant, category, note, date)
                                    showManualSheet = false
                                }
                            )
                        }
                    }
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        viewModel.checkNotificationListenerPermission()
    }
}`
  },
  {
    path: 'app/build.gradle.kts',
    name: 'app build.gradle.kts',
    language: 'gradle',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("kotlin-kapt")
}

android {
    namespace = "com.snap.spendsnap"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.snap.spendsnap"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    buildFeatures {
        compose = true
    }
    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.11"
    }
}

dependencies {
    val composeVersion = "1.6.4"
    val roomVersion = "2.6.1"

    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.activity:activity-compose:1.8.2")
    implementation("androidx.compose.ui:ui:$composeVersion")
    implementation("androidx.compose.material3:material3:1.2.1")
    implementation("androidx.navigation:navigation-compose:2.7.7")

    // Room DB
    implementation("androidx.room:room-runtime:$roomVersion")
    implementation("androidx.room:room-ktx:$roomVersion")
    kapt("androidx.room:room-compiler:$roomVersion")
}`
  },
  {
    path: 'notificationsender/MainActivity.kt',
    name: 'Test App MainActivity.kt',
    language: 'kotlin',
    content: `package com.snap.notificationsender

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.core.app.NotificationCompat

class MainActivity : ComponentActivity() {
    private val CHANNEL_ID = "payment_alerts"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        createNotificationChannel()

        setContent {
            MaterialTheme {
                Column(modifier = Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    Text("SpendSnap Mock Sender", style = MaterialTheme.typography.titleLarge)
                    Button(onClick = { postNotification("Google Pay", "Sent ₹450 to Swiggy via GPay") }) {
                        Text("Post Swiggy GPay (₹450)")
                    }
                    Button(onClick = { postNotification("PhonePe", "Rs.120.00 debited at Chai Point") }) {
                        Text("Post Chai Point (Rs 120)")
                    }
                }
            }
        }
    }

    private fun postNotification(title: String, text: String) {
        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(text)
            .setAutoCancel(true)

        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(101, builder.build())
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(CHANNEL_ID, "Alerts", NotificationManager.IMPORTANCE_DEFAULT)
            (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(channel)
        }
    }
}`
  }
];
