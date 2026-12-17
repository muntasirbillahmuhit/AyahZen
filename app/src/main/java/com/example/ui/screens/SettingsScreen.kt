package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.AyahZenUiState
import com.example.data.GeoLocationResult
import com.example.data.UserSettings
import com.example.ui.designsystem.AyahZenCard
import com.example.ui.designsystem.AyahZenIcons
import com.example.ui.designsystem.AyahZenTopBar
import com.example.ui.theme.AyahZenThemeTokens
import com.example.ui.theme.AyahZenTypography
import kotlinx.coroutines.delay

@Composable
fun SettingsScreen(
    uiState: AyahZenUiState,
    onUpdateSettings: (UserSettings) -> Unit,
    onReplayOnboarding: () -> Unit,
    initialCategory: SettingsCategory? = null,
    onConsumeInitialCategory: () -> Unit = {},
    onGpsLocationReceived: ((GeoLocationResult) -> Unit)? = null
) {
    var selectedCategory by remember { mutableStateOf<SettingsCategory?>(initialCategory) }
    val latestOnConsumeInitialCategory by rememberUpdatedState(onConsumeInitialCategory)

    LaunchedEffect(initialCategory) {
        if (initialCategory != null) {
            selectedCategory = initialCategory
            latestOnConsumeInitialCategory()
        }
    }

    if (selectedCategory != null) {
        BackHandler { selectedCategory = null }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .testTag("settings_screen")
    ) {
        AyahZenTopBar(
            title = selectedCategory?.title ?: "Settings",
            subtitle = selectedCategory?.let { "SETTINGS // ${it.indexLabel}" }
                ?: "AYAHZEN // CATEGORIES",
            onBackClick = selectedCategory?.let { { selectedCategory = null } }
        )

        Box(modifier = Modifier.weight(1f)) {
            AnimatedContent(
                targetState = selectedCategory,
                transitionSpec = {
                    val enterEasing = FastOutSlowInEasing
                    if (targetState != null) {
                        (slideInHorizontally(tween(280, easing = enterEasing)) { it / 2 } +
                            scaleIn(initialScale = 0.96f, animationSpec = tween(280, easing = enterEasing)) +
                            fadeIn(tween(240))) togetherWith
                            (slideOutHorizontally(tween(240, easing = enterEasing)) { -it / 5 } +
                                scaleOut(targetScale = 0.97f, animationSpec = tween(240, easing = enterEasing)) +
                                fadeOut(tween(180)))
                    } else {
                        (slideInHorizontally(tween(280, easing = enterEasing)) { -it / 2 } +
                            scaleIn(initialScale = 0.96f, animationSpec = tween(280, easing = enterEasing)) +
                            fadeIn(tween(240))) togetherWith
                            (slideOutHorizontally(tween(240, easing = enterEasing)) { it / 5 } +
                                scaleOut(targetScale = 0.97f, animationSpec = tween(240, easing = enterEasing)) +
                                fadeOut(tween(180)))
                    }
                },
                label = "settingsCategoryTransition",
                modifier = Modifier.fillMaxSize()
            ) { activeCategory ->
                if (activeCategory == null) {
                    SettingsCategoryList(
                        onSelectCategory = { selectedCategory = it }
                    )
                } else {
                    when (activeCategory) {
                        SettingsCategory.APPEARANCE -> AppearanceCategoryContent(
                            settings = uiState.settings,
                            onUpdateSettings = onUpdateSettings
                        )
                        SettingsCategory.LOCATION_PRAYER -> LocationPrayerCategoryContent(
                            settings = uiState.settings,
                            onUpdateSettings = onUpdateSettings,
                            onGpsLocationReceived = onGpsLocationReceived
                        )
                        SettingsCategory.QURAN -> QuranCategoryContent(
                            settings = uiState.settings,
                            onUpdateSettings = onUpdateSettings
                        )
                        SettingsCategory.NOTIFICATIONS -> NotificationsCategoryContent(
                            settings = uiState.settings,
                            onUpdateSettings = onUpdateSettings
                        )
                        SettingsCategory.LANGUAGE_REGION -> LanguageRegionCategoryContent(
                            settings = uiState.settings,
                            onUpdateSettings = onUpdateSettings
                        )
                        SettingsCategory.ABOUT -> AboutCategoryContent(
                            onReplayOnboarding = onReplayOnboarding
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SettingsCategoryList(
    onSelectCategory: (SettingsCategory) -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    val categories = remember { SettingsCategory.entries }
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .testTag("settings_category_list"),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item(key = "settings_module_banner") {
            Text(
                text = "06 // SYSTEM MODULES",
                style = AyahZenTypography.dotLabel,
                color = tokens.textMuted,
                modifier = Modifier.padding(horizontal = 4.dp, vertical = 2.dp)
            )
        }

        itemsIndexed(categories, key = { _, item -> item.id }) { index, category ->
            var appeared by remember(category.id) { mutableStateOf(false) }
            LaunchedEffect(category.id) {
                delay(index * 22L)
                appeared = true
            }
            val alpha by animateFloatAsState(
                targetValue = if (appeared) 1f else 0f,
                animationSpec = tween(220, easing = FastOutSlowInEasing),
                label = "cardAlpha_${category.id}"
            )
            val translateY by animateFloatAsState(
                targetValue = if (appeared) 0f else 18f,
                animationSpec = tween(240, easing = FastOutSlowInEasing),
                label = "cardOffset_${category.id}"
            )

            Column(
                modifier = Modifier.graphicsLayer {
                    this.alpha = alpha
                    translationY = translateY
                }
            ) {
                SettingsCategoryCard(
                    category = category,
                    onClick = { onSelectCategory(category) }
                )
                if (index < categories.lastIndex) {
                    Spacer(modifier = Modifier.height(10.dp))
                    HorizontalDivider(
                        modifier = Modifier.padding(horizontal = 12.dp),
                        thickness = 1.dp,
                        color = tokens.borderSubtle
                    )
                }
            }
        }
    }
}

@Composable
private fun SettingsCategoryCard(
    category: SettingsCategory,
    onClick: () -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    AyahZenCard(
        onClick = onClick,
        cornerRadius = 18.dp,
        contentPadding = PaddingValues(16.dp),
        modifier = Modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 76.dp)
            .testTag("settings_category_${category.id}")
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(48.dp)
                    .clip(RoundedCornerShape(13.dp))
                    .background(MaterialTheme.colorScheme.surfaceVariant)
                    .border(1.dp, tokens.borderSubtle, RoundedCornerShape(13.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = category.icon,
                    contentDescription = category.title,
                    tint = MaterialTheme.colorScheme.onSurface,
                    modifier = Modifier.size(22.dp)
                )
            }

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = category.indexLabel,
                    style = AyahZenTypography.dotLabel,
                    color = tokens.signalRed
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = category.title,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = category.description,
                    style = MaterialTheme.typography.bodySmall,
                    color = tokens.textMuted,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Box(
                modifier = Modifier
                    .size(34.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(MaterialTheme.colorScheme.surfaceVariant)
                    .border(1.dp, tokens.borderSubtle, RoundedCornerShape(10.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = AyahZenIcons.ChevronRight,
                    contentDescription = "Open ${category.title}",
                    tint = tokens.textMuted,
                    modifier = Modifier.size(18.dp)
                )
            }
        }
    }
}
