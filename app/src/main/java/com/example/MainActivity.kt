package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.data.AyahZenUiState
import com.example.data.AyahZenViewModel
import com.example.data.Surah
import com.example.data.ThemeMode
import com.example.data.UserSettings
import com.example.ui.designsystem.*
import com.example.ui.screens.*
import com.example.ui.theme.AyahZenTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val viewModel: AyahZenViewModel = viewModel()
            val uiState by viewModel.uiState.collectAsStateWithLifecycle()
            val lifecycleOwner = LocalLifecycleOwner.current

            DisposableEffect(lifecycleOwner, viewModel) {
                val observer = LifecycleEventObserver { _, event ->
                    if (event == Lifecycle.Event.ON_RESUME) {
                        viewModel.refreshOnForeground()
                    }
                }
                lifecycleOwner.lifecycle.addObserver(observer)
                onDispose {
                    lifecycleOwner.lifecycle.removeObserver(observer)
                }
            }

            AyahZenTheme(
                themeMode = uiState.settings.themeMode
            ) {
                AyahZenAppRoot(
                    viewModel = viewModel,
                    uiState = uiState
                )
            }
        }
    }
}

@Composable
fun AyahZenAppRoot(
    viewModel: AyahZenViewModel,
    uiState: AyahZenUiState,
    skipSplashForTest: Boolean = false
) {
    var showSplash by rememberSaveable { mutableStateOf(!skipSplashForTest) }

    when {
        showSplash -> {
            SplashScreen(onFinished = { showSplash = false })
        }
        !uiState.settings.onboardingCompleted -> {
            OnboardingScreen(onComplete = { viewModel.completeOnboarding() })
        }
        else -> {
            MainNavigationShell(viewModel = viewModel, uiState = uiState)
        }
    }
}

@Composable
private fun MainNavigationShell(
    viewModel: AyahZenViewModel,
    uiState: AyahZenUiState
) {
    var currentTab by rememberSaveable { mutableStateOf("home") }
    var pendingSettingsCategory by remember { mutableStateOf<SettingsCategory?>(null) }
    var showFullPlayer by remember { mutableStateOf(false) }

    val surahs by viewModel.surahs.collectAsStateWithLifecycle()
    val recitationMeta by viewModel.recitationMetaState.collectAsStateWithLifecycle()
    val downloadStates by viewModel.downloadStates.collectAsStateWithLifecycle()
    val tafsirState by viewModel.tafsirState.collectAsStateWithLifecycle()
    val multiAyahTafsirMap by viewModel.multiAyahTafsirMap.collectAsStateWithLifecycle()
    val translationsState by viewModel.translationsState.collectAsStateWithLifecycle()
    val scheduleDayState by viewModel.scheduleDayState.collectAsStateWithLifecycle()

    val homeLabel = stringResource(R.string.nav_home)
    val quranLabel = stringResource(R.string.nav_quran)
    val qiblaLabel = stringResource(R.string.nav_qibla)
    val toolsLabel = stringResource(R.string.nav_tools)
    val settingsLabel = stringResource(R.string.nav_settings)
    val navItems = remember(homeLabel, quranLabel, qiblaLabel, toolsLabel, settingsLabel) {
        listOf(
            AyahZenNavItem("home", homeLabel, AyahZenIcons.Home, "nav_home"),
            AyahZenNavItem("quran", quranLabel, AyahZenIcons.Quran, "nav_quran"),
            AyahZenNavItem("qibla", qiblaLabel, AyahZenIcons.Qibla, "nav_qibla"),
            AyahZenNavItem("tools", toolsLabel, AyahZenIcons.Tools, "nav_tools"),
            AyahZenNavItem("settings", settingsLabel, AyahZenIcons.Settings, "nav_settings")
        )
    }

    val selectedNavRoute = when (currentTab) {
        "tracker", "duas", "tasbeeh", "names", "hadith", "calculator" -> "tools"
        else -> currentTab
    }

    if (currentTab != "home" && !showFullPlayer) {
        BackHandler { currentTab = "home" }
    }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        val isExpandedWidth = maxWidth >= 600.dp

        val screenContent: @Composable (Modifier) -> Unit = { contentModifier ->
            Box(
                modifier = contentModifier
                    .fillMaxSize()
                    .background(MaterialTheme.colorScheme.background),
                contentAlignment = Alignment.TopCenter
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .widthIn(max = 760.dp)
                ) {
                    Crossfade(
                        targetState = currentTab,
                        animationSpec = tween(220),
                        label = "tabCrossfade"
                    ) { tab ->
                        when (tab) {
                            "home" -> HomeScreen(
                                uiState = uiState,
                                onNavigateTab = { currentTab = it },
                                onTogglePrayer = { viewModel.togglePrayerChecked(it) },
                                onToggleTheme = {
                                    val next = if (uiState.settings.themeMode == ThemeMode.LIGHT) {
                                        ThemeMode.DARK
                                    } else {
                                        ThemeMode.LIGHT
                                    }
                                    viewModel.updateSettings(uiState.settings.copy(themeMode = next))
                                },
                                onOpenLocationSettings = {
                                    pendingSettingsCategory = SettingsCategory.LOCATION_PRAYER
                                    currentTab = "settings"
                                },
                                onGpsLocationReceived = { viewModel.applyGpsLocation(it) },
                                onRefreshPrayerTimes = { viewModel.refreshPrayerTimesAndLocation() },
                                scheduleDayState = scheduleDayState,
                                onSelectScheduleDayOffset = { viewModel.loadScheduleDay(it) },
                                onRefreshScheduleDay = { viewModel.loadScheduleDay(it, forceRefresh = true) },
                                surahCount = surahs.size
                            )
                            "quran" -> QuranScreen(
                                surahs = surahs,
                                settings = uiState.settings,
                                bookmarkedAyahKeys = uiState.bookmarkedAyahKeys,
                                recitationState = recitationMeta,
                                reciters = viewModel.reciters,
                                downloadStates = downloadStates,
                                tafsirState = tafsirState,
                                multiAyahTafsirMap = multiAyahTafsirMap,
                                translationsState = translationsState,
                                tafsirSources = viewModel.tafsirSources,
                                onSelectTafsirSource = { viewModel.selectTafsirSource(it) },
                                onLoadAyahTafsir = { surahNum, ayahNum ->
                                    viewModel.loadAyahTafsirForReading(surahNum, ayahNum)
                                },
                                onToggleBookmark = { s, a -> viewModel.toggleAyahBookmark(s, a) },
                                onPlaySurah = { surahNum, ayahNum ->
                                    viewModel.playSurah(surahNum, ayahNum)
                                },
                                onSelectRecitationAyah = { viewModel.selectRecitationAyah(it) },
                                onTogglePlayPause = { viewModel.toggleRecitationPlayPause() },
                                onSelectReciter = { viewModel.selectReciter(it) },
                                onDownloadSurah = { viewModel.downloadSurahForOffline(it) },
                                onCancelDownload = { viewModel.cancelSurahDownload(it) },
                                onDeleteOfflineSurah = { viewModel.deleteOfflineSurah(it) },
                                onOpenSurah = { viewModel.loadSurahTransliterationIfNeeded(it) },
                                onOpenFullPlayer = { showFullPlayer = true }
                            )
                            "qibla" -> QiblaScreen(
                                uiState = uiState,
                                onUpdateSettings = { viewModel.updateSettings(it) },
                                onOpenSettings = {
                                    pendingSettingsCategory = SettingsCategory.LOCATION_PRAYER
                                    currentTab = "settings"
                                },
                                onGpsLocationReceived = { viewModel.applyGpsLocation(it) }
                            )
                            "tools", "tracker", "duas", "tasbeeh", "names", "hadith", "calculator" -> {
                                ToolsScreen(
                                    uiState = uiState,
                                    initialTool = if (tab == "tools") "hub" else tab,
                                    onTogglePrayer = { viewModel.togglePrayerChecked(it) },
                                    onIncrementTasbeeh = { viewModel.incrementTasbeeh() },
                                    onResetTasbeeh = { viewModel.resetTasbeeh() },
                                    onSelectTasbeehTarget = { viewModel.setTasbeehTarget(it) },
                                    onSelectTasbeehPhrase = { viewModel.setTasbeehPhrase(it) },
                                    onExitToHome = { currentTab = "home" }
                                )
                            }
                            "settings" -> SettingsScreen(
                                uiState = uiState,
                                onUpdateSettings = { viewModel.updateSettings(it) },
                                onReplayOnboarding = { viewModel.replayOnboarding() },
                                initialCategory = pendingSettingsCategory,
                                onConsumeInitialCategory = { pendingSettingsCategory = null },
                                onGpsLocationReceived = { viewModel.applyGpsLocation(it) }
                            )
                        }
                    }
                }
            }
        }

        if (isExpandedWidth) {
            Row(modifier = Modifier.fillMaxSize()) {
                AyahZenNavigationRail(
                    items = navItems,
                    selectedRoute = selectedNavRoute,
                    onSelect = {
                        if (it == "settings") pendingSettingsCategory = null
                        currentTab = it
                    }
                )
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.End + WindowInsetsSides.Bottom))
                ) {
                    screenContent(Modifier.weight(1f))
                    QuranMiniPlayerSlot(
                        viewModel = viewModel,
                        onExpand = { showFullPlayer = true }
                    )
                }
            }
        } else {
            Scaffold(
                modifier = Modifier.fillMaxSize(),
                containerColor = MaterialTheme.colorScheme.background,
                contentWindowInsets = WindowInsets.safeDrawing.only(WindowInsetsSides.Top),
                bottomBar = {
                    Column(modifier = Modifier.fillMaxWidth()) {
                        QuranMiniPlayerSlot(
                            viewModel = viewModel,
                            onExpand = { showFullPlayer = true }
                        )
                        AyahZenBottomBar(
                            items = navItems,
                            selectedRoute = selectedNavRoute,
                            onSelect = {
                                if (it == "settings") pendingSettingsCategory = null
                                currentTab = it
                            }
                        )
                    }
                }
            ) { innerPadding ->
                screenContent(Modifier.padding(innerPadding))
            }
        }

        QuranFullPlayerSlot(
            visible = showFullPlayer,
            viewModel = viewModel,
            surahs = surahs,
            settings = uiState.settings,
            onDismiss = { showFullPlayer = false }
        )
    }
}

@Composable
private fun QuranMiniPlayerSlot(
    viewModel: AyahZenViewModel,
    onExpand: () -> Unit
) {
    val recitationState by viewModel.recitationState.collectAsStateWithLifecycle()
    if (recitationState.hasActiveTrack) {
        QuranMiniPlayer(
            recitationState = recitationState,
            onTogglePlayPause = { viewModel.toggleRecitationPlayPause() },
            onSkipNext = { viewModel.skipNextAyahOrSurah() },
            onExpand = onExpand
        )
    }
}

@Composable
private fun QuranFullPlayerSlot(
    visible: Boolean,
    viewModel: AyahZenViewModel,
    surahs: List<Surah>,
    settings: UserSettings,
    onDismiss: () -> Unit
) {
    val recitationState by viewModel.recitationState.collectAsStateWithLifecycle()
    val downloadStates by viewModel.downloadStates.collectAsStateWithLifecycle()
    val translationsState by viewModel.translationsState.collectAsStateWithLifecycle()

    QuranFullPlayerOverlay(
        visible = visible,
        recitationState = recitationState,
        surahs = surahs,
        reciters = viewModel.reciters,
        downloadStates = downloadStates,
        translationsState = translationsState,
        settings = settings,
        translationEditions = viewModel.translationEditions,
        onDismiss = onDismiss,
        onTogglePlayPause = { viewModel.toggleRecitationPlayPause() },
        onSkipNext = { viewModel.skipNextAyahOrSurah() },
        onSkipPrevious = { viewModel.skipPreviousAyahOrSurah() },
        onSkipNextSurah = { viewModel.skipNextSurah() },
        onSkipPreviousSurah = { viewModel.skipPreviousSurah() },
        onSeekTo = { viewModel.seekRecitationTo(it) },
        onCycleRepeatMode = { viewModel.cycleRecitationRepeatMode() },
        onToggleAutoPlayNextSurah = { viewModel.toggleAutoPlayNextSurah() },
        onSelectReciter = { viewModel.selectReciter(it) },
        onSelectSurahAyah = { surahNum, ayahNum ->
            if (surahNum == recitationState.currentSurahNumber) {
                viewModel.selectRecitationAyah(ayahNum)
            } else {
                viewModel.playSurah(surahNum, ayahNum)
            }
        },
        onSelectTranslationEdition = { viewModel.selectTranslationEdition(it) },
        onDownloadSurah = { viewModel.downloadSurahForOffline(it) },
        onCancelDownload = { viewModel.cancelSurahDownload(it) },
        onDeleteOfflineSurah = { viewModel.deleteOfflineSurah(it) }
    )
}
