package com.snap.spendsnap.data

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
)
