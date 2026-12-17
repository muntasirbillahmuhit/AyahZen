package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.AsmaName
import com.example.data.AyahZenUiState
import com.example.data.IslamicData
import com.example.data.PrayerCalculator
import com.example.ui.designsystem.*
import com.example.ui.theme.AyahZenThemeTokens
import com.example.ui.theme.AyahZenTypography
import java.util.Locale

@Composable
fun HadithCollectionView() {
    val tokens = AyahZenThemeTokens.colors
    var search by remember { mutableStateOf("") }
    var selectedCollection by remember { mutableStateOf("All") }
    var expandedId by remember { mutableStateOf<String?>(null) }

    val collections = remember {
        listOf("All") + IslamicData.sampleHadiths.map { it.collection }.distinct()
    }

    val filtered = remember(search, selectedCollection) {
        IslamicData.sampleHadiths.filter { h ->
            val matchCol = selectedCollection == "All" || h.collection == selectedCollection
            val matchText = search.isBlank() ||
                h.english.contains(search, ignoreCase = true) ||
                h.chapter.contains(search, ignoreCase = true) ||
                h.narrator.contains(search, ignoreCase = true)
            matchCol && matchText
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 18.dp, vertical = 12.dp)
            .testTag("tool_hadith_view"),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        AyahZenTextField(
            value = search,
            onValueChange = { search = it },
            placeholder = "Search Hadith by keyword or narrator...",
            leadingIcon = AyahZenIcons.Search
        )

        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(collections) { col ->
                FilterChipItem(
                    label = col.uppercase(),
                    selected = selectedCollection == col,
                    onClick = { selectedCollection = col }
                )
            }
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            items(filtered, key = { it.id }) { hadith ->
                val isExpanded = expandedId == hadith.id
                AyahZenCard(
                    onClick = { expandedId = if (isExpanded) null else hadith.id }
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        DotMatrixBadge(text = hadith.collection)
                        DotMatrixBadge(text = hadith.grade, accentRed = true)
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        text = hadith.chapter.uppercase(),
                        style = MaterialTheme.typography.labelSmall,
                        color = tokens.textMuted
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = hadith.arabic,
                        style = MaterialTheme.typography.titleLarge.copy(lineHeight = 32.sp),
                        color = MaterialTheme.colorScheme.onBackground,
                        textAlign = TextAlign.End,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "\"${hadith.english}\"",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "NARRATED BY ${hadith.narrator.uppercase()}",
                        style = MaterialTheme.typography.labelSmall,
                        color = tokens.textMuted
                    )
                    AnimatedVisibility(visible = isExpanded && hadith.explanation.isNotBlank()) {
                        Column {
                            Spacer(modifier = Modifier.height(10.dp))
                            DotMatrixDivider()
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = hadith.explanation,
                                style = MaterialTheme.typography.bodySmall,
                                color = tokens.textMuted
                            )
                            if (hadith.bookReference.isNotBlank()) {
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(
                                    text = hadith.bookReference,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = tokens.signalRed
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun DailyDuasView() {
    val tokens = AyahZenThemeTokens.colors
    var search by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("All") }

    val categories = remember {
        listOf("All") + IslamicData.sampleDuas.map { it.category }.distinct()
    }

    val filtered = remember(search, selectedCategory) {
        IslamicData.sampleDuas.filter { dua ->
            val matchCat = selectedCategory == "All" || dua.category == selectedCategory
            val matchSearch = search.isBlank() ||
                dua.title.contains(search, ignoreCase = true) ||
                dua.translation.contains(search, ignoreCase = true)
            matchCat && matchSearch
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 18.dp, vertical = 12.dp)
            .testTag("tool_duas_view"),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        AyahZenTextField(
            value = search,
            onValueChange = { search = it },
            placeholder = "Search Duas...",
            leadingIcon = AyahZenIcons.Search
        )

        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(categories) { category ->
                FilterChipItem(
                    label = category.uppercase(),
                    selected = selectedCategory == category,
                    onClick = { selectedCategory = category }
                )
            }
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            items(filtered, key = { it.id }) { dua ->
                AyahZenCard {
                    DotMatrixBadge(text = dua.category)
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        text = dua.title,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onBackground
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        text = dua.arabic,
                        style = MaterialTheme.typography.titleLarge.copy(lineHeight = 34.sp),
                        color = MaterialTheme.colorScheme.onBackground,
                        textAlign = TextAlign.End,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        text = dua.transliteration,
                        style = MaterialTheme.typography.bodySmall,
                        color = tokens.signalRed
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = dua.translation,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    DotMatrixDivider()
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = dua.reference.uppercase(),
                        style = MaterialTheme.typography.labelSmall,
                        color = tokens.textMuted
                    )
                    if (dua.virtue.isNotBlank()) {
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = dua.virtue,
                            style = MaterialTheme.typography.bodySmall,
                            color = tokens.textMuted
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun AsmaUlHusnaView() {
    val tokens = AyahZenThemeTokens.colors
    var search by remember { mutableStateOf("") }
    var inspectedName by remember { mutableStateOf<AsmaName?>(null) }

    val filtered = remember(search) {
        if (search.isBlank()) IslamicData.sampleAsma
        else IslamicData.sampleAsma.filter {
            it.transliteration.contains(search, ignoreCase = true) ||
                it.english.contains(search, ignoreCase = true) ||
                it.meaning.contains(search, ignoreCase = true) ||
                it.number.toString() == search.trim()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 18.dp, vertical = 12.dp)
            .testTag("tool_names_view"),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        AyahZenTextField(
            value = search,
            onValueChange = { search = it },
            placeholder = "Search 99 Names by number or meaning...",
            leadingIcon = AyahZenIcons.Search
        )

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            items(filtered, key = { it.number }) { item ->
                AyahZenCard(
                    onClick = { inspectedName = item },
                    cornerRadius = 16.dp,
                    contentPadding = PaddingValues(14.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(14.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(42.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(MaterialTheme.colorScheme.surfaceVariant)
                                    .border(1.dp, tokens.borderSubtle, RoundedCornerShape(10.dp)),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = item.number.toString().padStart(2, '0'),
                                    style = AyahZenTypography.monoTabular.copy(fontWeight = FontWeight.Bold)
                                )
                            }
                            Column {
                                Text(
                                    text = item.transliteration,
                                    style = MaterialTheme.typography.titleMedium
                                )
                                Text(
                                    text = item.english,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = tokens.textMuted
                                )
                            }
                        }
                        Text(
                            text = item.arabic,
                            style = MaterialTheme.typography.headlineSmall,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                    }
                }
            }
        }
    }

    inspectedName?.let { name ->
        AyahZenDialog(
            title = name.transliteration,
            subtitle = "NAME ${name.number.toString().padStart(2, '0')} OF 99",
            onDismissRequest = { inspectedName = null }
        ) {
            Text(
                text = name.arabic,
                style = MaterialTheme.typography.displayMedium,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth()
            )
            Text(
                text = name.english.uppercase(),
                style = MaterialTheme.typography.labelLarge,
                color = tokens.signalRed,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth()
            )
            Text(
                text = name.meaning,
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@Composable
fun DigitalTasbeehView(
    uiState: AyahZenUiState,
    onIncrement: () -> Unit,
    onReset: () -> Unit,
    onSelectTarget: (Int) -> Unit,
    onSelectPhrase: (Int) -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    val haptic = LocalHapticFeedback.current
    var showResetConfirm by remember { mutableStateOf(false) }

    val phrase = IslamicData.tasbeehPhrases.getOrElse(uiState.tasbeehPhraseIndex) {
        IslamicData.tasbeehPhrases.first()
    }
    val progress = (uiState.tasbeehCount.toFloat() / uiState.tasbeehTarget.coerceAtLeast(1))
        .coerceIn(0f, 1f)
    val animatedSweep by animateFloatAsState(
        targetValue = progress * 360f,
        animationSpec = tween(220),
        label = "tasbeehSweep"
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(18.dp)
            .testTag("tool_tasbeeh_view"),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        // Phrase Chips
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(IslamicData.tasbeehPhrases.size) { index ->
                val p = IslamicData.tasbeehPhrases[index]
                FilterChipItem(
                    label = p.first.uppercase(),
                    selected = uiState.tasbeehPhraseIndex == index,
                    onClick = { onSelectPhrase(index) }
                )
            }
        }

        // Arabic & Meaning Card
        AyahZenCard {
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(
                    text = phrase.second,
                    style = MaterialTheme.typography.headlineLarge,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Text(
                    text = phrase.first.uppercase(),
                    style = MaterialTheme.typography.labelLarge,
                    color = tokens.signalRed
                )
                Text(
                    text = phrase.third,
                    style = MaterialTheme.typography.bodySmall,
                    color = tokens.textMuted
                )
            }
        }

        // Interactive Circular Dot-Matrix Counter Ring
        val borderCol = tokens.borderSubtle
        val signalRed = tokens.signalRed
        Box(
            modifier = Modifier
                .size(236.dp)
                .clip(CircleShape)
                .background(MaterialTheme.colorScheme.surface)
                .border(1.dp, tokens.borderStrong, CircleShape)
                .clickable {
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    onIncrement()
                }
                .testTag("tasbeeh_tap_ring"),
            contentAlignment = Alignment.Center
        ) {
            Canvas(modifier = Modifier.fillMaxSize().padding(14.dp)) {
                drawArc(
                    color = borderCol,
                    startAngle = -90f,
                    sweepAngle = 360f,
                    useCenter = false,
                    style = Stroke(width = 6.dp.toPx(), cap = StrokeCap.Round)
                )
                drawArc(
                    color = signalRed,
                    startAngle = -90f,
                    sweepAngle = animatedSweep,
                    useCenter = false,
                    style = Stroke(width = 6.dp.toPx(), cap = StrokeCap.Round)
                )
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = "${uiState.tasbeehCount}",
                    style = AyahZenTypography.dotClockLarge,
                    color = MaterialTheme.colorScheme.onBackground,
                    modifier = Modifier.testTag("tasbeeh_count_text")
                )
                Text(
                    text = "TARGET // ${uiState.tasbeehTarget}",
                    style = AyahZenTypography.dotLabel,
                    color = tokens.textMuted
                )
            }
        }

        // Target Selector
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf(33, 99, 100, 1000).forEach { targetVal ->
                val isSelected = uiState.tasbeehTarget == targetVal
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .defaultMinSize(minHeight = 44.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(
                            if (isSelected) MaterialTheme.colorScheme.primary
                            else MaterialTheme.colorScheme.surface
                        )
                        .border(
                            1.dp,
                            if (isSelected) MaterialTheme.colorScheme.primary else tokens.borderSubtle,
                            RoundedCornerShape(10.dp)
                        )
                        .clickable { onSelectTarget(targetVal) },
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "$targetVal",
                        style = AyahZenTypography.monoTabular,
                        color = if (isSelected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                    )
                }
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            AyahZenButton(
                text = "Reset",
                onClick = { showResetConfirm = true },
                style = AyahZenButtonStyle.OUTLINED,
                leadingIcon = AyahZenIcons.Refresh,
                modifier = Modifier.weight(1f),
                testTag = "tasbeeh_reset_button"
            )
            AyahZenButton(
                text = "Count (+1)",
                onClick = {
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    onIncrement()
                },
                style = AyahZenButtonStyle.ACCENT_RED,
                modifier = Modifier.weight(1.6f),
                testTag = "tasbeeh_increment_button"
            )
        }

        Text(
            text = "LIFETIME DHIKR COUNT: ${uiState.tasbeehLifetime}",
            style = MaterialTheme.typography.labelSmall,
            color = tokens.textMuted
        )
    }

    if (showResetConfirm) {
        AyahZenDialog(
            title = "Reset Counter?",
            subtitle = "TASBEEH SESSION",
            onDismissRequest = { showResetConfirm = false },
            confirmText = "Reset",
            onConfirm = {
                onReset()
                showResetConfirm = false
            }
        ) {
            Text(
                text = "Your current count (${uiState.tasbeehCount}) will reset to zero. Your lifetime total (${uiState.tasbeehLifetime}) remains preserved.",
                style = MaterialTheme.typography.bodyMedium,
                color = tokens.textMuted
            )
        }
    }
}

@Composable
fun PrayerTrackerView(
    uiState: AyahZenUiState,
    onTogglePrayer: (String) -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    val prayers = listOf(
        "Fajr" to uiState.prayerTimes.fajr,
        "Dhuhr" to uiState.prayerTimes.dhuhr,
        "Asr" to uiState.prayerTimes.asr,
        "Maghrib" to uiState.prayerTimes.maghrib,
        "Isha" to uiState.prayerTimes.isha
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(18.dp)
            .testTag("tool_tracker_view"),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        AyahZenCard(highlighted = true) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "DAILY COMPLETION",
                        style = AyahZenTypography.dotLabel,
                        color = tokens.textMuted
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "${uiState.completedPrayersCount} / 5 PRAYED",
                        style = AyahZenTypography.dotDisplayMedium.copy(fontSize = 28.sp)
                    )
                }
                DotMatrixBadge(
                    text = "${uiState.streakDays}D STREAK",
                    accentRed = uiState.completedPrayersCount == 5
                )
            }
            Spacer(modifier = Modifier.height(14.dp))
            DotMatrixProgressBar(progress = uiState.prayerProgressFraction, segments = 5)
        }

        prayers.forEach { (name, time) ->
            val checked = uiState.prayerChecked[name] == true
            val isNext = uiState.nextPrayer.name.equals(name, ignoreCase = true)
            val passed = PrayerCalculator.hasPrayerPassed(time, uiState.prayerTimes.timezone)

            AyahZenCard(
                onClick = { onTogglePrayer(name) },
                accentBorder = checked,
                cornerRadius = 16.dp,
                contentPadding = PaddingValues(16.dp),
                modifier = Modifier.testTag("tracker_row_${name.lowercase()}")
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(28.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .background(
                                    if (checked) tokens.signalRed
                                    else MaterialTheme.colorScheme.surfaceVariant
                                )
                                .border(
                                    1.dp,
                                    if (checked) tokens.signalRed else tokens.borderStrong,
                                    RoundedCornerShape(8.dp)
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            if (checked) {
                                Icon(
                                    imageVector = AyahZenIcons.Check,
                                    contentDescription = "$name completed",
                                    tint = androidx.compose.ui.graphics.Color.White,
                                    modifier = Modifier.size(16.dp)
                                )
                            }
                        }

                        Column {
                            Text(
                                text = name,
                                style = MaterialTheme.typography.titleMedium
                            )
                            Text(
                                text = when {
                                    checked -> "COMPLETED"
                                    isNext -> "UP NEXT"
                                    passed -> "TIME ELAPSED"
                                    else -> "UPCOMING"
                                },
                                style = MaterialTheme.typography.labelSmall,
                                color = if (isNext && !checked) tokens.signalRed else tokens.textMuted
                            )
                        }
                    }

                    Text(
                        text = time,
                        style = AyahZenTypography.monoTabular.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.onBackground
                    )
                }
            }
        }
    }
}

@Composable
fun ZakatCalculatorView() {
    val tokens = AyahZenThemeTokens.colors
    var cashInput by remember { mutableStateOf("10000") }
    var goldSilverInput by remember { mutableStateOf("0") }
    var investmentsInput by remember { mutableStateOf("0") }
    var liabilitiesInput by remember { mutableStateOf("0") }
    var nisabThreshold by remember { mutableStateOf("5500") }

    val cash = cashInput.toDoubleOrNull() ?: 0.0
    val gold = goldSilverInput.toDoubleOrNull() ?: 0.0
    val invest = investmentsInput.toDoubleOrNull() ?: 0.0
    val debt = liabilitiesInput.toDoubleOrNull() ?: 0.0
    val nisab = nisabThreshold.toDoubleOrNull() ?: 5500.0

    val netWealth = (cash + gold + invest - debt).coerceAtLeast(0.0)
    val eligible = netWealth >= nisab && netWealth > 0.0
    val zakatDue = if (eligible) netWealth * 0.025 else 0.0

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(18.dp)
            .testTag("tool_zakat_view"),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        AyahZenCard(
            highlighted = eligible,
            accentBorder = eligible
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "ESTIMATED ZAKAT DUE (2.5%)",
                    style = AyahZenTypography.dotLabel,
                    color = tokens.textMuted
                )
                DotMatrixBadge(
                    text = if (eligible) "ABOVE NISAB" else "BELOW NISAB",
                    accentRed = eligible
                )
            }
            Spacer(modifier = Modifier.height(10.dp))
            Text(
                text = String.format(Locale.US, "$%,.2f", zakatDue),
                style = AyahZenTypography.dotClockLarge.copy(fontSize = 42.sp),
                color = MaterialTheme.colorScheme.onBackground
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "NET ZAKATABLE WEALTH: ${String.format(Locale.US, "$%,.2f", netWealth)}",
                style = AyahZenTypography.monoTabular,
                color = tokens.textMuted
            )
        }

        AyahZenCard {
            Text(
                text = "ASSET & LIABILITY INPUTS",
                style = AyahZenTypography.dotLabel,
                color = tokens.textMuted
            )
            Spacer(modifier = Modifier.height(12.dp))
            AyahZenTextField(
                value = cashInput,
                onValueChange = { cashInput = it },
                placeholder = "0.00",
                label = "Cash & Bank Balances ($)",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                testTag = "zakat_cash_input"
            )
            Spacer(modifier = Modifier.height(10.dp))
            AyahZenTextField(
                value = goldSilverInput,
                onValueChange = { goldSilverInput = it },
                placeholder = "0.00",
                label = "Gold & Silver Value ($)",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal)
            )
            Spacer(modifier = Modifier.height(10.dp))
            AyahZenTextField(
                value = investmentsInput,
                onValueChange = { investmentsInput = it },
                placeholder = "0.00",
                label = "Investments & Business Inventory ($)",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal)
            )
            Spacer(modifier = Modifier.height(10.dp))
            AyahZenTextField(
                value = liabilitiesInput,
                onValueChange = { liabilitiesInput = it },
                placeholder = "0.00",
                label = "Immediate Debts / Liabilities ($)",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal)
            )
            Spacer(modifier = Modifier.height(10.dp))
            AyahZenTextField(
                value = nisabThreshold,
                onValueChange = { nisabThreshold = it },
                placeholder = "5500",
                label = "Nisab Threshold ($)",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal)
            )
        }
    }
}
