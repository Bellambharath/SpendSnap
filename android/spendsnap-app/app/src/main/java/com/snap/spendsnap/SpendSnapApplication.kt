package com.snap.spendsnap

import android.app.Application
import com.snap.spendsnap.data.AppDatabase
import com.snap.spendsnap.data.ExpenseRepository

class SpendSnapApplication : Application() {
    val database by lazy { AppDatabase.getDatabase(this) }
    val repository by lazy { ExpenseRepository(database.expenseDao()) }
}
