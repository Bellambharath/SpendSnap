package com.snap.spendsnap.ui.screens

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.snap.spendsnap.data.Category
import com.snap.spendsnap.data.ExpenseEntity
import com.snap.spendsnap.ui.viewmodel.ExpenseViewModel
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.*

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun HomeScreen(
    viewModel: ExpenseViewModel,
    onAddExpenseClick: () -> Unit
) {
    val unconfirmedExpenses by viewModel.unconfirmedExpenses.collectAsState()
    val confirmedExpenses by viewModel.confirmedExpenses.collectAsState()
    val isGranted by viewModel.isNotificationListenerGranted.collectAsState()

    var activeExpenseToReview by remember { mutableStateOf<ExpenseEntity?>(null) }

    val currencyFormatter = remember {
        NumberFormat.getCurrencyInstance(Locale("en", "IN")).apply {
            maximumFractionDigits = 2
        }
    }

    val dateFormatter = remember { SimpleDateFormat("dd MMMM yyyy", Locale.getDefault()) }

    Scaffold(
        floatingActionButton = {
            FloatingActionButton(
                onClick = onAddExpenseClick,
                containerColor = MaterialTheme.colorScheme.primary
            ) {
                Icon(Icons.Default.Add, contentDescription = "Add Expense")
            }
        }
    ) { paddingValues ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Permission status warning banner if not granted
            if (!isGranted) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(
                            containerColor = MaterialTheme.colorScheme.errorContainer
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 8.dp)
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Text(
                                "Notification capture is disabled",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onErrorContainer
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                "SpendSnap cannot capture UPI payment alerts. Go to Settings or Onboarding to enable notification access.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onErrorContainer.copy(alpha = 0.8f)
                            )
                        }
                    }
                }
            }

            // UNCONFIRMED SECTION
            if (unconfirmedExpenses.isNotEmpty()) {
                item {
                    Text(
                        text = "Unconfirmed Captures (${unconfirmedExpenses.size})",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.secondary,
                        modifier = Modifier.padding(top = 8.dp)
                    )
                }

                items(unconfirmedExpenses) { expense ->
                    UnconfirmedExpenseCard(
                        expense = expense,
                        formatter = currencyFormatter,
                        onReview = { activeExpenseToReview = expense },
                        onQuickConfirm = {
                            viewModel.confirmExpense(
                                expense,
                                expense.merchant,
                                Category.valueOf(expense.category),
                                expense.note,
                                expense.amount
                            )
                        },
                        onDelete = { viewModel.deleteExpense(expense) }
                    )
                }
            }

            // CONFIRMED EXPENSES HEADER
            item {
                Text(
                    text = "Transaction History",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onBackground,
                    modifier = Modifier.padding(top = 16.dp, bottom = 4.dp)
                )
            }

            if (confirmedExpenses.isEmpty()) {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 48.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "No expenses recorded yet.\nStart manual entry or trigger a payment!",
                            style = MaterialTheme.typography.bodyLarge,
                            color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.5f),
                            textAlign = androidx.compose.ui.text.style.TextAlign.Center
                        )
                    }
                }
            } else {
                // Group confirmed expenses by date
                val grouped = confirmedExpenses.groupBy {
                    dateFormatter.format(Date(it.date))
                }

                grouped.forEach { (dateStr, expensesForDate) ->
                    stickyHeader {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(MaterialTheme.colorScheme.background)
                                .padding(vertical = 4.dp)
                        ) {
                            Text(
                                text = dateStr,
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.6f)
                            )
                        }
                    }

                    items(expensesForDate) { expense ->
                        ConfirmedExpenseRow(
                            expense = expense,
                            formatter = currencyFormatter,
                            onDelete = { viewModel.deleteExpense(expense) }
                        )
                    }
                }
            }
        }

        // Active review dialog
        activeExpenseToReview?.let { expense ->
            ReviewDialog(
                expense = expense,
                onDismiss = { activeExpenseToReview = null },
                onConfirm = { payee, cat, note, amt ->
                    viewModel.confirmExpense(expense, payee, cat, note, amt)
                    activeExpenseToReview = null
                },
                onDelete = {
                    viewModel.deleteExpense(expense)
                    activeExpenseToReview = null
                }
            )
        }
    }
}

@Composable
fun UnconfirmedExpenseCard(
    expense: ExpenseEntity,
    formatter: NumberFormat,
    onReview: () -> Unit,
    onQuickConfirm: () -> Unit,
    onDelete: () -> Unit
) {
    Card(
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.primaryContainer
        ),
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onReview() }
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Captured from ${expense.paymentMethod}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.7f)
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = expense.merchant,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onPrimaryContainer
                    )
                }
                Text(
                    text = formatter.format(expense.amount),
                    style = MaterialTheme.typography.titleLarge,
                    color = MaterialTheme.colorScheme.onPrimaryContainer
                )
            }
            Spacer(modifier = Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onDelete) {
                    Icon(
                        Icons.Default.Delete,
                        contentDescription = "Ignore",
                        tint = MaterialTheme.colorScheme.error
                    )
                }
                Spacer(modifier = Modifier.width(8.dp))
                Button(
                    onClick = onQuickConfirm,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.primary
                    )
                ) {
                    Icon(Icons.Default.Check, contentDescription = "Quick Confirm")
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Quick Confirm")
                }
            }
        }
    }
}

@Composable
fun ConfirmedExpenseRow(
    expense: ExpenseEntity,
    formatter: NumberFormat,
    onDelete: () -> Unit
) {
    val category = try {
        Category.valueOf(expense.category)
    } catch (e: Exception) {
        Category.OTHER
    }

    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surface
        )
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = category.icon,
                style = MaterialTheme.typography.headlineMedium,
                modifier = Modifier.padding(end = 12.dp)
            )
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = expense.merchant,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = category.displayName,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                    )
                    if (!expense.note.isNullOrBlank()) {
                        Text(
                            text = " • ${expense.note}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f)
                        )
                    }
                }
            }
            Column(horizontalAlignment = Alignment.End) {
                Text(
                    text = formatter.format(expense.amount),
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Text(
                    text = expense.paymentMethod,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.4f)
                )
            }
        }
    }
}

@Composable
fun ReviewDialog(
    expense: ExpenseEntity,
    onDismiss: () -> Unit,
    onConfirm: (merchant: String, category: Category, note: String?, amount: Double) -> Unit,
    onDelete: () -> Unit
) {
    var merchant by remember { mutableStateOf(expense.merchant) }
    var amountStr by remember { mutableStateOf(expense.amount.toString()) }
    var note by remember { mutableStateOf(expense.note ?: "") }
    var selectedCategory by remember { mutableStateOf(try { Category.valueOf(expense.category) } catch (e: Exception) { Category.OTHER }) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Review Captured Expense") },
        text = {
            Column(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = amountStr,
                    onValueChange = { amountStr = it },
                    label = { Text("Amount (₹)") },
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = merchant,
                    onValueChange = { merchant = it },
                    label = { Text("Merchant / Payee") },
                    modifier = Modifier.fillMaxWidth()
                )
                Text("Category", style = MaterialTheme.typography.titleSmall)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Category.values().forEach { cat ->
                        FilterChip(
                            selected = selectedCategory == cat,
                            onClick = { selectedCategory = cat },
                            label = { Text("${cat.icon} ${cat.displayName}") }
                        )
                    }
                }
                OutlinedTextField(
                    value = note,
                    onValueChange = { note = it },
                    label = { Text("Optional Note") },
                    modifier = Modifier.fillMaxWidth()
                )
                if (expense.rawNotificationText != null) {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                        modifier = Modifier.padding(top = 8.dp)
                    ) {
                        Column(modifier = Modifier.padding(8.dp)) {
                            Text("Raw Notification Alert:", style = MaterialTheme.typography.labelSmall)
                            Text(expense.rawNotificationText, style = MaterialTheme.typography.bodySmall, maxLines = 4)
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(onClick = {
                val amt = amountStr.toDoubleOrNull() ?: expense.amount
                onConfirm(merchant, selectedCategory, note, amt)
            }) {
                Text("Confirm")
            }
        },
        dismissButton = {
            TextButton(onClick = onDelete) {
                Text("Delete / Dismiss", color = MaterialTheme.colorScheme.error)
            }
        }
    )
}
