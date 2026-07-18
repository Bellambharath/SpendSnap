package com.snap.spendsnap.data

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

    @Query("SELECT * FROM expenses WHERE date >= :since ORDER BY date DESC")
    fun getExpensesSince(since: Long): Flow<List<ExpenseEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertExpense(expense: ExpenseEntity): Long

    @Update
    suspend fun updateExpense(expense: ExpenseEntity)

    @Delete
    suspend fun deleteExpense(expense: ExpenseEntity)

    @Query("DELETE FROM expenses WHERE id = :id")
    suspend fun deleteExpenseById(id: Long)

    // Deduplication check: see if there's any expense with same amount and merchant in the last X milliseconds
    @Query("SELECT * FROM expenses WHERE amount = :amount AND merchant = :merchant AND date >= :since LIMIT 1")
    suspend fun findDuplicateExpense(amount: Double, merchant: String, since: Long): ExpenseEntity?
}
