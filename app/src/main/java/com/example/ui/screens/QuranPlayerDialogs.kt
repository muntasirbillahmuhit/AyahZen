package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.Reciter
import com.example.data.Surah
import com.example.data.TafsirSource
import com.example.data.TranslationCatalog
import com.example.data.TranslationEdition
import com.example.ui.designsystem.AyahZenDialog
import com.example.ui.designsystem.AyahZenIcons
import com.example.ui.designsystem.AyahZenTextField
import com.example.ui.theme.AyahZenThemeTokens
import com.example.ui.theme.AyahZenTypography

@Composable
fun TranslatorPickerDialog(
    editions: List<TranslationEdition>,
    selectedKey: String,
    onSelectEdition: (String) -> Unit,
    onDismiss: () -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    var query by remember { mutableStateOf("") }
    var languageFilter by remember { mutableStateOf("all") }

    val supportedEditions = remember(editions) {
        editions.filter { it.language in TranslationCatalog.supportedLanguages }
    }

    val availableLanguages = remember(supportedEditions) {
        val seen = linkedMapOf<String, String>()
        seen["all"] = "All"
        supportedEditions.forEach { ed ->
            seen.putIfAbsent(ed.language, ed.languageName)
        }
        seen.entries.toList()
    }

    val filtered = remember(supportedEditions, query, languageFilter) {
        val q = query.trim()
        supportedEditions.filter { ed ->
            val matchesLang = languageFilter == "all" || ed.language == languageFilter
            val matchesQuery = q.isEmpty() ||
                ed.author.contains(q, ignoreCase = true) ||
                ed.languageName.contains(q, ignoreCase = true) ||
                ed.language.equals(q, ignoreCase = true)
            matchesLang && matchesQuery
        }
    }

    AyahZenDialog(
        title = "Translation Source",
        subtitle = "SINGLE TRANSLATION • ${supportedEditions.size} SOURCES",
        onDismissRequest = onDismiss,
        dismissText = "Close"
    ) {
        AyahZenTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = "Search Bangla or English translator...",
            leadingIcon = AyahZenIcons.Search,
            testTag = "translator_search_input"
        )

        LazyRow(
            modifier = Modifier
                .fillMaxWidth()
                .testTag("translator_language_filter_row"),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            items(availableLanguages, key = { it.key }) { (code, label) ->
                val isSelected = languageFilter == code
                Box(
                    modifier = Modifier
                        .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
                        .clickable(role = Role.Tab) { languageFilter = code }
                        .testTag("translator_lang_filter_$code"),
                    contentAlignment = Alignment.Center
                ) {
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(10.dp))
                            .background(
                                if (isSelected) MaterialTheme.colorScheme.primary
                                else MaterialTheme.colorScheme.surfaceVariant
                            )
                            .border(
                                1.dp,
                                if (isSelected) MaterialTheme.colorScheme.primary else tokens.borderSubtle,
                                RoundedCornerShape(10.dp)
                            )
                            .padding(horizontal = 12.dp, vertical = 7.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = label,
                            style = AyahZenTypography.dotLabel.copy(fontSize = 10.sp),
                            color = if (isSelected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                        )
                    }
                }
            }
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 320.dp)
                .testTag("translator_picker_list"),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(filtered, key = { it.key }) { edition ->
                val isSelected = edition.key == selectedKey
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .defaultMinSize(minHeight = 56.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(
                            if (isSelected) tokens.signalRedContainer
                            else MaterialTheme.colorScheme.surfaceVariant
                        )
                        .border(
                            1.dp,
                            if (isSelected) tokens.signalRed.copy(alpha = 0.6f) else tokens.borderSubtle,
                            RoundedCornerShape(12.dp)
                        )
                        .clickable(
                            role = Role.RadioButton,
                            onClick = { onSelectEdition(edition.key) }
                        )
                        .padding(start = 14.dp, end = 8.dp, top = 8.dp, bottom = 8.dp)
                        .testTag("translator_option_${edition.key}"),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(3.dp)
                    ) {
                        Text(
                            text = edition.author,
                            style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                            color = if (isSelected) tokens.signalRed else MaterialTheme.colorScheme.onSurface,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(4.dp))
                                    .background(MaterialTheme.colorScheme.surface)
                                    .border(1.dp, tokens.borderSubtle, RoundedCornerShape(4.dp))
                                    .padding(horizontal = 5.dp, vertical = 1.dp)
                            ) {
                                Text(
                                    text = edition.languageName.uppercase(),
                                    style = AyahZenTypography.dotLabel.copy(fontSize = 8.sp),
                                    color = if (isSelected) tokens.signalRed else tokens.textMuted
                                )
                            }
                            Text(
                                text = if (edition.isBundled) "OFFLINE READY" else "ONLINE",
                                style = AyahZenTypography.dotLabel.copy(fontSize = 8.sp),
                                color = tokens.textMuted
                            )
                        }
                    }

                    RadioButton(
                        selected = isSelected,
                        onClick = null,
                        colors = RadioButtonDefaults.colors(
                            selectedColor = tokens.signalRed,
                            unselectedColor = tokens.textMuted
                        ),
                        modifier = Modifier.padding(4.dp)
                    )
                }
            }
        }
    }
}

@Composable
fun TafsirPickerDialog(
    sources: List<TafsirSource>,
    selectedSourceId: Int,
    onSelect: (Int) -> Unit,
    onDismiss: () -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    AyahZenDialog(
        title = "Select Tafsir Book",
        subtitle = "AUTHENTIC QURAN EXPLANATION",
        onDismissRequest = onDismiss
    ) {
        LazyColumn(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 360.dp)
                .testTag("tafsir_picker_list"),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(sources, key = { it.id }) { source ->
                val isSelected = source.id == selectedSourceId
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .defaultMinSize(minHeight = 52.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(
                            if (isSelected) tokens.signalRedContainer
                            else MaterialTheme.colorScheme.surfaceVariant
                        )
                        .border(
                            1.dp,
                            if (isSelected) tokens.signalRed.copy(alpha = 0.6f) else tokens.borderSubtle,
                            RoundedCornerShape(12.dp)
                        )
                        .clickable { onSelect(source.id) }
                        .padding(horizontal = 14.dp, vertical = 10.dp)
                        .testTag("tafsir_option_${source.id}"),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text(
                                text = source.name,
                                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                                color = if (isSelected) tokens.signalRed else MaterialTheme.colorScheme.onSurface
                            )
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(4.dp))
                                    .background(if (source.language == "bn") tokens.signalRedContainer else MaterialTheme.colorScheme.surfaceVariant)
                                    .padding(horizontal = 4.dp, vertical = 1.dp)
                            ) {
                                Text(
                                    text = source.language.uppercase(),
                                    style = AyahZenTypography.dotLabel.copy(fontSize = 8.sp),
                                    color = if (source.language == "bn") tokens.signalRed else MaterialTheme.colorScheme.onSurface
                                )
                            }
                        }
                        Text(
                            text = source.author,
                            style = MaterialTheme.typography.labelSmall,
                            color = tokens.textMuted
                        )
                    }
                    if (isSelected) {
                        Icon(
                            imageVector = AyahZenIcons.Check,
                            contentDescription = "Selected",
                            tint = tokens.signalRed,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun ReciterPickerDialog(
    reciters: List<Reciter>,
    selectedReciterId: String,
    onSelect: (String) -> Unit,
    onDismiss: () -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    AyahZenDialog(
        title = "Select Qari",
        subtitle = "QURAN RECITER VOICE",
        onDismissRequest = onDismiss
    ) {
        LazyColumn(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 360.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(reciters, key = { it.id }) { reciter ->
                val isSelected = reciter.id == selectedReciterId
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .defaultMinSize(minHeight = 52.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(
                            if (isSelected) tokens.signalRedContainer
                            else MaterialTheme.colorScheme.surfaceVariant
                        )
                        .border(
                            1.dp,
                            if (isSelected) tokens.signalRed.copy(alpha = 0.6f) else tokens.borderSubtle,
                            RoundedCornerShape(12.dp)
                        )
                        .clickable { onSelect(reciter.id) }
                        .padding(horizontal = 14.dp, vertical = 10.dp)
                        .testTag("reciter_option_${reciter.id}"),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = reciter.name,
                            style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                            color = if (isSelected) tokens.signalRed else MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = "${reciter.arabicName} • ${reciter.style}",
                            style = MaterialTheme.typography.labelSmall,
                            color = tokens.textMuted
                        )
                    }
                    if (isSelected) {
                        Icon(
                            imageVector = AyahZenIcons.Check,
                            contentDescription = "Selected",
                            tint = tokens.signalRed,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun SurahQuickPickerDialog(
    surahs: List<Surah>,
    currentSurahNumber: Int,
    onSelect: (Int) -> Unit,
    onDismiss: () -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    var query by remember { mutableStateOf("") }
    val filtered = remember(surahs, query) {
        if (query.isBlank()) surahs
        else surahs.filter {
            it.englishName.contains(query, ignoreCase = true) ||
                it.number.toString() == query.trim() ||
                it.name.contains(query)
        }
    }

    AyahZenDialog(
        title = "Jump to Surah",
        subtitle = "${surahs.size} SURAHS",
        onDismissRequest = onDismiss
    ) {
        AyahZenTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = "Search Surah...",
            leadingIcon = AyahZenIcons.Search
        )
        LazyColumn(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 300.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            items(filtered, key = { it.number }) { surah ->
                val isSelected = surah.number == currentSurahNumber
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .defaultMinSize(minHeight = 48.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (isSelected) tokens.signalRedContainer else MaterialTheme.colorScheme.surfaceVariant)
                        .clickable { onSelect(surah.number) }
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "${surah.number.toString().padStart(3, '0')}. ${surah.englishName}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = if (isSelected) tokens.signalRed else MaterialTheme.colorScheme.onSurface
                    )
                    Text(
                        text = surah.name,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
            }
        }
    }
}

@Composable
fun AyahQuickPickerDialog(
    surah: Surah,
    currentAyahInSurah: Int,
    onSelect: (Int) -> Unit,
    onDismiss: () -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    AyahZenDialog(
        title = "Select Ayah",
        subtitle = "${surah.englishName.uppercase()} • ${surah.numberOfAyahs} AYAHS",
        onDismissRequest = onDismiss
    ) {
        LazyColumn(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 320.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            items(surah.ayahs, key = { it.number }) { ayah ->
                val isSelected = ayah.numberInSurah == currentAyahInSurah
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .defaultMinSize(minHeight = 48.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (isSelected) tokens.signalRedContainer else MaterialTheme.colorScheme.surfaceVariant)
                        .clickable { onSelect(ayah.numberInSurah) }
                        .padding(horizontal = 12.dp, vertical = 10.dp)
                        .testTag("jump_ayah_option_${ayah.numberInSurah}"),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Ayah ${ayah.numberInSurah}",
                        style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                        color = if (isSelected) tokens.signalRed else MaterialTheme.colorScheme.onSurface
                    )
                    Text(
                        text = ayah.text,
                        style = MaterialTheme.typography.bodyMedium,
                        color = tokens.textMuted,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier
                            .weight(1f)
                            .padding(start = 12.dp),
                        textAlign = TextAlign.End
                    )
                }
            }
        }
    }
}
