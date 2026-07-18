package com.snap.notificationsender

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.core.app.NotificationCompat

class MainActivity : ComponentActivity() {

    private val CHANNEL_ID = "payment_alerts"
    private var notificationId = 100

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        createNotificationChannel()

        setContent {
            MaterialTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(24.dp),
                        verticalArrangement = Arrangement.spacedBy(16.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            "SpendSnap Notification Sender",
                            style = MaterialTheme.typography.titleLarge
                        )
                        Text(
                            "This helper app posts fake payment notifications so you can test SpendSnap's listener service on an emulator without installing actual bank apps.",
                            style = MaterialTheme.typography.bodyMedium
                        )

                        HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp))

                        Button(
                            onClick = {
                                postNotification(
                                    title = "Google Pay",
                                    text = "Sent ₹450 to Chai Point. UPI Ref: 4821039.",
                                    packageName = "com.google.android.apps.nbu.paisa.user"
                                )
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Post Google Pay Notification (₹450)")
                        }

                        Button(
                            onClick = {
                                postNotification(
                                    title = "PhonePe Alert",
                                    text = "Paid Rs.120.00 to Swiggy. Transaction successful.",
                                    packageName = "com.phonepe.app"
                                )
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Post PhonePe Notification (Rs.120)")
                        }

                        Button(
                            onClick = {
                                postNotification(
                                    title = "Paytm App",
                                    text = "Debited ₹1,599.00 for Netflix Subscription.",
                                    packageName = "net.one97.paytm"
                                )
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Post Paytm Notification (₹1,599)")
                        }

                        Button(
                            onClick = {
                                postNotification(
                                    title = "+91 9876543210",
                                    text = "Txn alert: Your a/c x4812 has been debited by Rs 2,500.00 on 17-Jul-26. Ref: Zomato Order.",
                                    packageName = "com.google.android.apps.messaging"
                                )
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Post Bank SMS Notification (Rs 2,500)")
                        }
                    }
                }
            }
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val name = "Payment Alerts Simulator"
            val descriptionText = "Simulates real bank and UPI alerts"
            val importance = NotificationManager.IMPORTANCE_DEFAULT
            val channel = NotificationChannel(CHANNEL_ID, name, importance).apply {
                description = descriptionText
            }
            val notificationManager: NotificationManager =
                getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            notificationManager.createNotificationChannel(channel)
        }
    }

    private fun postNotification(title: String, text: String, packageName: String) {
        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(text)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)

        val notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        notificationManager.notify(notificationId++, builder.build())
    }
}
