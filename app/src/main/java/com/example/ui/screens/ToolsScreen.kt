package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.data.AyahZenUiState
import com.example.data.IslamicData
import com.example.ui.designsystem.*
import com.example.ui.theme.AyahZenThemeTokens
import com.example.ui.theme.AyahZenTypography

private data class ToolHubEntry(
    val id: String,
    val index: String,
    val title: String,
    val subtitle: String,
    val icon: ImageVector,
    val accentRed: Boolean = false
)

private val TOOL_ENTRIES by lazy {
    listOf(
        ToolHubEntry("hadith", "01", "Hadith Collections", "Sahih al-Bukhari, Muslim, Nawawi & Riyad as-Salihin", AyahZenIcons.Hadith),
        ToolHubEntry("duas", "02", "Daily Duas", "20+ authentic supplications with references & virtues", AyahZenIcons.Dua),
        ToolHubEntry("names", "03", "99 Names of Allah", "Complete Asma ul Husna with meanings & reflections", AyahZenIcons.Names),
        ToolHubEntry("tasbeeh", "04", "Digital Tasbeeh", "Haptic geometric dhikr ring with custom targets", AyahZenIcons.Tasbeeh, accentRed = true),
        ToolHubEntry("tracker", "05", "Prayer Tracker", "Log 5 daily obligatory prayers and build streaks", AyahZenIcons.Tracker),
        ToolHubEntry("calculator", "06", "Zakat Calculator", "Nisab-aware 2.5% annual charity breakdown", AyahZenIcons.Zakat)
    )
}

@Composable
fun ToolsScreen(
    uiState: AyahZenUiState,
    initialTool: String = "hub",
    onTogglePrayer: (String) -> Unit,
    onIncrementTasbeeh: () -> Unit,
    onResetTasbeeh: () -> Unit,
    onSelectTasbeehTarget: (Int) -> Unit,
    onSelectTasbeehPhrase: (Int) -> Unit,
    onExitToHome: (() -> Unit)? = null
) {
    var activeTool by remember(initialTool) { mutableStateOf(initialTool) }
    var showEventsDialog by remember { mutableStateOf(false) }
    val tokens = AyahZenThemeTokens.colors

    if (activeTool != "hub") {
        BackHandler {
            if (initialTool != "hub" && onExitToHome != null) {
                onExitToHome()
            } else {
                activeTool = "hub"
            }
        }
    }

    val toolEntries = TOOL_ENTRIES

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .testTag("tools_screen")
    ) {
        if (activeTool != "hub") {
            val title = when (activeTool) {
                "hadith" -> "Hadith Collections"
                "duas" -> "Daily Duas"
                "names" -> "99 Names of Allah"
                "tasbeeh" -> "Digital Tasbeeh"
                "tracker" -> "Prayer Tracker"
                "calculator" -> "Zakat Calculator"
                else -> "Tools"
            }
            val sub = when (activeTool) {
                "hadith" -> "SUNNAH // AUTHENTIC BOOKS"
                "duas" -> "SUPPLICATIONS // HISN AL-MUSLIM"
                "names" -> "ASMA UL HUSNA // 99 ATTRIBUTES"
                "tasbeeh" -> "DHIKR // HAPTIC COUNTER"
                "tracker" -> "WORSHIP // DAILY CHECKLIST"
                "calculator" -> "CHARITY // NISAB 2.5%"
                else -> "UTILITIES"
            }
            AyahZenTopBar(
                title = title,
                subtitle = sub,
                onBackClick = {
                    if (initialTool != "hub" && onExitToHome != null) {
                        onExitToHome()
                    } else {
                        activeTool = "hub"
                    }
                }
            )
        } else {
            AyahZenTopBar(
                title = "Spiritual Tools",
                subtitle = "UTILITIES // 06 MODULES",
                trailingAction = {
                    AyahZenButton(
                        text = "Hijri Events",
                        onClick = { showEventsDialog = true },
                        style = AyahZenButtonStyle.OUTLINED
                    )
                }
            )
        }

        when (activeTool) {
            "hadith" -> HadithCollectionView()
            "duas" -> DailyDuasView()
            "names" -> AsmaUlHusnaView()
            "tasbeeh" -> DigitalTasbeehView(
                uiState = uiState,
                onIncrement = onIncrementTasbeeh,
                onReset = onResetTasbeeh,
                onSelectTarget = onSelectTasbeehTarget,
                onSelectPhrase = onSelectTasbeehPhrase
            )
            "tracker" -> PrayerTrackerView(
                uiState = uiState,
                onTogglePrayer = onTogglePrayer
            )
            "calculator" -> ZakatCalculatorView()
            else -> {
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .testTag("tools_hub_list"),
                    contentPadding = PaddingValues(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    items(toolEntries, key = { it.id }) { entry ->
                        AyahZenCard(
                            onClick = { activeTool = entry.id },
                            cornerRadius = 16.dp,
                            modifier = Modifier.testTag("hub_tool_${entry.id}")
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(14.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Text(
                                        text = entry.index,
                                        style = AyahZenTypography.monoTabular,
                                        color = if (entry.accentRed) tokens.signalRed else tokens.textMuted
                                    )
                                    Icon(
                                        imageVector = entry.icon,
                                        contentDescription = entry.title,
                                        tint = MaterialTheme.colorScheme.onBackground,
                                        modifier = Modifier.size(22.dp)
                                    )
                                }
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = entry.title,
                                        style = MaterialTheme.typography.titleMedium,
                                        color = MaterialTheme.colorScheme.onBackground
                                    )
                                    Spacer(modifier = Modifier.height(2.dp))
                                    Text(
                                        text = entry.subtitle,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = tokens.textMuted
                                    )
                                }
                                Icon(
                                    imageVector = AyahZenIcons.ChevronRight,
                                    contentDescription = null,
                                    tint = tokens.textMuted
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    if (showEventsDialog) {
        AyahZenDialog(
            title = "Islamic Calendar",
            subtitle = "SACRED DATES // ${uiState.hijriDate.year} AH",
            onDismissRequest = { showEventsDialog = false }
        ) {
            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 300.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(
                    IslamicData.islamicEvents,
                    key = { "${it.hijriDate}_${it.title}" }
                ) { event ->
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = event.title,
                                style = MaterialTheme.typography.titleSmall
                            )
                            DotMatrixBadge(text = event.hijriDate, accentRed = event.isHoliday)
                        }
                        Text(
                            text = event.description,
                            style = MaterialTheme.typography.bodySmall,
                            color = tokens.textMuted
                        )
                    }
                }
            }
        }
    }
}
