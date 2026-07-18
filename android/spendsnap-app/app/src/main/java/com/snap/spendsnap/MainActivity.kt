package com.snap.spendsnap

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Info
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.snap.spendsnap.ui.screens.DashboardScreen
import com.snap.spendsnap.ui.screens.HomeScreen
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

                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    if (!isPermissionGranted && !userSkippedPermission) {
                        OnboardingScreen(
                            onGrantSuccess = {
                                viewModel.checkNotificationListenerPermission()
                            },
                            onSkip = {
                                userSkippedPermission = true
                            }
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
        // Check permissions again in case user returned from Settings
        viewModel.checkNotificationListenerPermission()
    }
}

@Composable
fun MainContainer(
    viewModel: ExpenseViewModel,
    onAddExpenseClick: () -> Unit
) {
    val navController = rememberNavController()
    var selectedTab by remember { mutableIntStateOf(0) }

    Scaffold(
        bottomBar = {
            NavigationBar {
                NavigationBarItem(
                    selected = selectedTab == 0,
                    onClick = {
                        selectedTab = 0
                        navController.navigate("home") {
                            popUpTo("home") { saveState = true }
                            launchSingleTop = true
                            restoreState = true
                        }
                    },
                    icon = { Icon(Icons.Default.Home, contentDescription = "Home") },
                    label = { Text("Tracker") }
                )
                NavigationBarItem(
                    selected = selectedTab == 1,
                    onClick = {
                        selectedTab = 1
                        navController.navigate("dashboard") {
                            popUpTo("home") { saveState = true }
                            launchSingleTop = true
                            restoreState = true
                        }
                    },
                    icon = { Icon(Icons.Default.Info, contentDescription = "Dashboard") },
                    label = { Text("Dashboard") }
                )
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = "home",
            modifier = Modifier.padding(innerPadding)
        ) {
            composable("home") {
                HomeScreen(
                    viewModel = viewModel,
                    onAddExpenseClick = onAddExpenseClick
                )
            }
            composable("dashboard") {
                DashboardScreen(viewModel = viewModel)
            }
        }
    }
}
