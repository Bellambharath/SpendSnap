package com.snap.spendsnap.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.snap.spendsnap.data.Category
import com.snap.spendsnap.data.ExpenseEntity
import com.snap.spendsnap.ui.viewmodel.ExpenseViewModel
import java.text.NumberFormat
import java.util.*

@Composable
fun DashboardScreen(viewModel: ExpenseViewModel) {
    val confirmedExpenses by viewModel.confirmedExpenses.collectAsState()

    val currencyFormatter = remember {
        NumberFormat.getCurrencyInstance(Locale("en", "IN")).apply {
            maximumFractionDigits = 0
        }
    }

    // Calculations
    val totalSpent = remember(confirmedExpenses) {
        confirmedExpenses.sumOf { it.amount }
    }

    val categoryBreakdown = remember(confirmedExpenses) {
        val groups = confirmedExpenses.groupBy { it.category }
        Category.values().map { cat ->
            val sum = groups[cat.name]?.sumOf { it.amount } ?: 0.0
            CategoryShare(cat, sum)
        }.sortedByDescending { it.amount }
    }

    val topMerchants = remember(confirmedExpenses) {
        confirmedExpenses.groupBy { it.merchant.trim() }
            .mapValues { entry -> entry.value.sumOf { it.amount } }
            .toList()
            .sortedByDescending { it.second }
            .take(3)
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // SUMMARY CARD
        item {
            Card(
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.primaryContainer
                ),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = "Total Spent This Month",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.8f)
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = currencyFormatter.format(totalSpent),
                        style = MaterialTheme.typography.headlineLarge,
                        color = MaterialTheme.colorScheme.onPrimaryContainer
                    )
                }
            }
        }

        // CHART BREAKDOWN
        item {
            Text(
                text = "Category Breakdown",
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onBackground
            )
        }

        items(categoryBreakdown) { share ->
            val percentage = if (totalSpent > 0) (share.amount / totalSpent).toFloat() else 0f
            CategoryProgressRow(
                share = share,
                percentage = percentage,
                formatter = currencyFormatter
            )
        }

        // TOP MERCHANTS
        item {
            Text(
                text = "Top 3 Merchants",
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.padding(top = 8.dp)
            )
        }

        if (topMerchants.isEmpty()) {
            item {
                Text(
                    text = "No merchants recorded yet.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.5f)
                )
            }
        } else {
            items(topMerchants) { merchantGroup ->
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surface
                    )
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = merchantGroup.first,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = currencyFormatter.format(merchantGroup.second),
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                }
            }
        }
    }
}

data class CategoryShare(val category: Category, val amount: Double)

@Composable
fun CategoryProgressRow(
    share: CategoryShare,
    percentage: Float,
    formatter: NumberFormat
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surface
        )
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(share.category.icon, modifier = Modifier.padding(end = 8.dp))
                    Text(share.category.displayName, style = MaterialTheme.typography.bodyLarge)
                }
                Text(
                    text = formatter.format(share.amount),
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurface
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
            LinearProgressIndicator(
                progress = percentage,
                modifier = Modifier.fillMaxWidth().height(8.dp),
                color = MaterialTheme.colorScheme.primary,
                trackColor = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.1f)
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "${(percentage * 100).toInt()}% of total spend",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f)
            )
        }
    }
}
