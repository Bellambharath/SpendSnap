package com.snap.spendsnap.data

import kotlinx.coroutines.flow.Flow

class ExpenseRepository(private val expenseDao: ExpenseDao) {
    val allExpenses: Flow<List<ExpenseEntity>> = expenseDao.getAllExpensesFlow()
    val unconfirmedExpenses: Flow<List<ExpenseEntity>> = expenseDao.getUnconfirmedExpensesFlow()
    val confirmedExpenses: Flow<List<ExpenseEntity>> = expenseDao.getConfirmedExpensesFlow()

    fun getExpensesSince(since: Long): Flow<List<ExpenseEntity>> = expenseDao.getExpensesSince(since)

    suspend fun insertExpense(expense: ExpenseEntity): Long {
        return expenseDao.insertExpense(expense)
    }

    suspend fun updateExpense(expense: ExpenseEntity) {
        expenseDao.updateExpense(expense)
    }

    suspend fun deleteExpense(expense: ExpenseEntity) {
        expenseDao.deleteExpense(expense)
    }

    suspend fun deleteExpenseById(id: Long) {
        expenseDao.deleteExpenseById(id)
    }

    suspend fun isDuplicate(amount: Double, merchant: String, timestamp: Long, timeWindowMs: Long = 60000L): Boolean {
        val since = timestamp - timeWindowMs
        val duplicate = expenseDao.findDuplicateExpense(amount, merchant, since)
        return duplicate != null
    }
}
