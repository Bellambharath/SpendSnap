package com.snap.spendsnap.ui.viewmodel

import android.app.Application
import android.content.Context
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.snap.spendsnap.SpendSnapApplication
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

    // Expenses streams from Repository, auto-updating StateFlows
    val unconfirmedExpenses: StateFlow<List<ExpenseEntity>> = repository.unconfirmedExpenses
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000L), emptyList())

    val confirmedExpenses: StateFlow<List<ExpenseEntity>> = repository.confirmedExpenses
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000L), emptyList())

    val allExpenses: StateFlow<List<ExpenseEntity>> = repository.allExpenses
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000L), emptyList())

    // Permission state
    private val _isNotificationListenerGranted = MutableStateFlow(false)
    val isNotificationListenerGranted: StateFlow<Boolean> = _isNotificationListenerGranted.asStateFlow()

    init {
        checkNotificationListenerPermission()
    }

    fun checkNotificationListenerPermission() {
        val context = application.applicationContext
        val enabledListeners = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners")
        val packageName = context.packageName
        val isGranted = enabledListeners?.contains(packageName) == true
        _isNotificationListenerGranted.value = isGranted
    }

    // Insert Manual Expense
    fun insertManualExpense(amount: Double, merchant: String, category: Category, note: String?, date: Long) {
        viewModelScope.launch {
            val expense = ExpenseEntity(
                amount = amount,
                merchant = merchant.trim().ifEmpty { "Manual Expense" },
                category = category.name,
                paymentMethod = "Manual Cash",
                date = date,
                note = note?.trim()?.ifEmpty { null },
                source = "MANUAL",
                status = "CONFIRMED"
            )
            repository.insertExpense(expense)
        }
    }

    // Confirm captured notification expense with category or changes
    fun confirmExpense(expense: ExpenseEntity, updatedMerchant: String, updatedCategory: Category, updatedNote: String?, updatedAmount: Double) {
        viewModelScope.launch {
            val updated = expense.copy(
                merchant = updatedMerchant.trim().ifEmpty { expense.merchant },
                category = updatedCategory.name,
                note = updatedNote?.trim()?.ifEmpty { null },
                amount = updatedAmount,
                status = "CONFIRMED"
            )
            repository.updateExpense(updated)
        }
    }

    // Delete or dismiss false positive expense
    fun deleteExpense(expense: ExpenseEntity) {
        viewModelScope.launch {
            repository.deleteExpense(expense)
        }
    }

    class Factory(
        private val application: Application,
        private val repository: ExpenseRepository
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(ExpenseViewModel::class.java)) {
                return ExpenseViewModel(application, repository) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class")
        }
    }
}
