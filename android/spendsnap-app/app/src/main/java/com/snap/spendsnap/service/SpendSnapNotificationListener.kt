package com.snap.spendsnap.service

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

    // Whitelist packages
    private val WHITELISTED_PACKAGES = setOf(
        "com.google.android.apps.nbu.paisa.user", // Google Pay
        "com.phonepe.app",                        // PhonePe
        "net.one97.paytm",                        // Paytm
        "com.google.android.apps.messaging",       // Google Messages (SMS)
        "com.android.mms"                         // Default Samsung/Android SMS
    )

    // Regex compilation for currency and amounts
    // Capture numbers after ₹, Rs., Rs, INR, etc., handles comma separators
    private val amountRegex = Pattern.compile(
        "(?:(?:Rs\\.?|INR|₹)\\s*([0-9,]+(?:\\.[0-9]{2})?))|([0-9,]+(?:\\.[0-9]{2})?\\s*(?:Rupees|INR|₹))",
        Pattern.CASE_INSENSITIVE
    )

    // Keywords to classify notification text as transaction
    private val TRANSACTION_KEYWORDS = listOf(
        "debited", "credited", "paid", "sent", "received", "spent", "txn", "transaction", "transfer"
    )

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        super.onNotificationPosted(sbn)
        if (sbn == null) return

        val packageName = sbn.packageName
        val notification = sbn.notification ?: return

        // Ignore group summary notifications
        if ((notification.flags and Notification.FLAG_GROUP_SUMMARY) != 0) {
            Log.d(TAG, "Ignoring group summary notification from $packageName")
            return
        }

        // Check package whitelist or fallback check for common SMS / payment signals
        val isWhitelisted = WHITELISTED_PACKAGES.contains(packageName)
        val extras = notification.extras ?: return
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
        val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString() ?: ""
        val bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString() ?: ""

        val fullText = "$title $text $bigText"

        Log.d(TAG, "Notification received from $packageName: Title: '$title', Text: '$text'")

        // Filter: Check package whitelist or check if contains currency symbols and transaction keywords
        if (!isWhitelisted && !containsPaymentKeywords(fullText)) {
            Log.d(TAG, "Notification did not match filters.")
            return
        }

        // Extract amount and merchant
        val amount = extractAmount(fullText) ?: return
        val merchant = extractMerchant(fullText, title, packageName)
        val paymentMethod = mapPackageToPaymentMethod(packageName, fullText)
        val timestamp = sbn.postTime

        scope.launch {
            val app = application as SpendSnapApplication
            val repository = app.repository

            // Deduplicate: same amount + merchant within last 60 seconds (60,000ms)
            if (repository.isDuplicate(amount, merchant, timestamp, 60000L)) {
                Log.d(TAG, "Duplicate transaction detected (Amount: $amount, Merchant: $merchant). Skipping.")
                return@launch
            }

            // Classify category based on merchant name
            val category = autoClassifyCategory(merchant)

            val expense = ExpenseEntity(
                amount = amount,
                merchant = merchant,
                category = category,
                paymentMethod = paymentMethod,
                date = timestamp,
                source = "NOTIFICATION",
                status = "UNCONFIRMED",
                rawNotificationText = "Package: $packageName\nTitle: $title\nText: $text"
            )

            val insertedId = repository.insertExpense(expense)
            Log.d(TAG, "Successfully captured and saved expense ID: $insertedId, Amount: ₹$amount, Payee: $merchant")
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
            // Find group that matched
            val matchStr = matcher.group(1) ?: matcher.group(2) ?: matcher.group()
            // Clean string: remove currency symbols, spaces, commas
            val cleanStr = matchStr.replace(Regex("[^0-9.]"), "")
            return cleanStr.toDoubleOrNull()
        }
        return null
    }

    private fun extractMerchant(fullText: String, title: String, packageName: String): String {
        val lowerText = fullText.lowercase()

        // Common payment messages parsing rules
        // GPay structure often contains "to [Merchant]" or "at [Merchant]"
        // PhonePe often: "paid to [Merchant]"
        val toPatterns = listOf(
            Pattern.compile("to\\s+([A-Za-z0-9\\s&']{2,25})\\s*(?:via|from|on|using|ref|for|debited|spent|balance)", Pattern.CASE_INSENSITIVE),
            Pattern.compile("at\\s+([A-Za-z0-9\\s&']{2,25})\\s*(?:via|from|on|using|ref|for|debited|spent|balance)", Pattern.CASE_INSENSITIVE),
            Pattern.compile("paid\\s+([A-Za-z0-9\\s&']{2,25})", Pattern.CASE_INSENSITIVE),
            Pattern.compile("spent\\s+on\\s+([A-Za-z0-9\\s&']{2,25})", Pattern.CASE_INSENSITIVE),
            Pattern.compile("sent\\s+to\\s+([A-Za-z0-9\\s&']{2,25})", Pattern.CASE_INSENSITIVE)
        )

        for (pattern in toPatterns) {
            val matcher = pattern.matcher(fullText)
            if (matcher.find()) {
                val found = matcher.group(1)?.trim()
                if (!found.isNullOrBlank() && !found.lowercase().contains("rs") && !found.lowercase().contains("inr")) {
                    return found.replace(Regex("\\s+"), " ")
                }
            }
        }

        // Fallbacks
        if (title.isNotBlank() && title != "SMS" && title != "Notification" && !title.lowercase().contains("pay")) {
            return title.trim()
        }

        // Detect packages
        return when (packageName) {
            "com.google.android.apps.nbu.paisa.user" -> "Google Pay Merchant"
            "com.phonepe.app" -> "PhonePe Payee"
            "net.one97.paytm" -> "Paytm Merchant"
            else -> "UPI Merchant"
        }
    }

    private fun mapPackageToPaymentMethod(packageName: String, text: String): String {
        val lowerText = text.lowercase()
        if (packageName == "com.google.android.apps.nbu.paisa.user" || lowerText.contains("gpay") || lowerText.contains("google pay")) {
            return "Google Pay"
        }
        if (packageName == "com.phonepe.app" || lowerText.contains("phonepe")) {
            return "PhonePe"
        }
        if (packageName == "net.one97.paytm" || lowerText.contains("paytm")) {
            return "Paytm"
        }
        if (lowerText.contains("upi")) {
            return "UPI"
        }
        if (lowerText.contains("card") || lowerText.contains("credit card") || lowerText.contains("debit card")) {
            return "Card"
        }
        if (packageName.contains("message") || packageName.contains("mms")) {
            return "SMS Alert"
        }
        return "Digital Wallet"
    }

    private fun autoClassifyCategory(merchant: String): String {
        val name = merchant.lowercase()
        return when {
            name.contains("swiggy") || name.contains("zomato") || name.contains("food") || 
            name.contains("restaurant") || name.contains("cafe") || name.contains("starbucks") || 
            name.contains("hotel") || name.contains("eats") || name.contains("canteen") || 
            name.contains("chai") || name.contains("dhaba") -> "FOOD"

            name.contains("uber") || name.contains("ola") || name.contains("rapido") || 
            name.contains("irctc") || name.contains("metro") || name.contains("travel") || 
            name.contains("flight") || name.contains("train") || name.contains("cab") || 
            name.contains("auto") || name.contains("petrol") || name.contains("fuel") -> "TRAVEL"

            name.contains("amazon") || name.contains("flipkart") || name.contains("myntra") || 
            name.contains("shopping") || name.contains("mall") || name.contains("mart") || 
            name.contains("store") || name.contains("retail") || name.contains("supermarket") || 
            name.contains("grocery") || name.contains("blinkit") || name.contains("instamart") || 
            name.contains("zepto") -> "SHOPPING"

            name.contains("bill") || name.contains("recharge") || name.contains("electricity") || 
            name.contains("bescom") || name.contains("telecom") || name.contains("jio") || 
            name.contains("airtel") || name.contains("vi ") || name.contains("broadband") || 
            name.contains("wifi") || name.contains("gas") || name.contains("water") -> "BILLS"

            name.contains("netflix") || name.contains("prime") || name.contains("spotify") || 
            name.contains("theatre") || name.contains("cinema") || name.contains("pvr") || 
            name.contains("bookmyshow") || name.contains("entertainment") || name.contains("game") || 
            name.contains("club") -> "ENTERTAINMENT"

            else -> "OTHER"
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        job.cancel()
    }
}
