package com.example.ui.screens

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.ui.designsystem.AyahZenButton
import com.example.ui.designsystem.AyahZenButtonStyle
import com.example.ui.designsystem.DotMatrixDivider
import com.example.ui.theme.AyahZenColors
import com.example.ui.theme.AyahZenTypography
import kotlinx.coroutines.launch

private data class OnboardingPage(
    val indexLabel: String,
    val tag: String,
    val title: String,
    val description: String,
    val drawableRes: Int,
    val isCircularImage: Boolean = false
)

private val ONBOARDING_PAGES = listOf(
    OnboardingPage(
        indexLabel = "01 / 03",
        tag = "SPIRITUAL RHYTHM",
        title = "Find Peace.\nLive Islam.",
        description = "A calm, monochrome sanctuary with astronomical prayer times, Hijri dates, and zero visual clutter.",
        drawableRes = R.drawable.img_onboarding_zen
    ),
    OnboardingPage(
        indexLabel = "02 / 03",
        tag = "SACRED KNOWLEDGE",
        title = "Quran, Hadith\n& Daily Dhikr.",
        description = "Read the Noble Quran with precision typography, explore authentic Hadiths, 99 Names, Duas, and Digital Tasbeeh.",
        drawableRes = R.drawable.img_onboarding_quran
    ),
    OnboardingPage(
        indexLabel = "03 / 03",
        tag = "TRUE ALIGNMENT",
        title = "Qibla Radar &\nDaily Tracker.",
        description = "Align seamlessly toward the Kaaba using live device sensors and maintain your daily prayer consistency.",
        drawableRes = R.drawable.img_onboarding_compass,
        isCircularImage = true
    )
)

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun OnboardingScreen(
    onComplete: () -> Unit
) {
    val pages = ONBOARDING_PAGES
    val pagerState = rememberPagerState(pageCount = { pages.size })
    val scope = rememberCoroutineScope()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AyahZenColors.PureBlack)
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(24.dp)
            .testTag("onboarding_screen"),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .clip(CircleShape)
                        .background(AyahZenColors.SignalRed)
                )
                Text(
                    text = "AYAHZEN",
                    style = AyahZenTypography.dotLabel,
                    color = AyahZenColors.OffWhite
                )
            }
            Box(
                modifier = Modifier
                    .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .clickable { onComplete() }
                    .padding(horizontal = 12.dp, vertical = 10.dp)
                    .testTag("onboarding_skip_button"),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "SKIP",
                    style = MaterialTheme.typography.labelLarge,
                    color = AyahZenColors.ConcreteGray
                )
            }
        }

        HorizontalPager(
            state = pagerState,
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
        ) { pageIdx ->
            val page = pages[pageIdx]
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(vertical = 16.dp),
                verticalArrangement = Arrangement.SpaceEvenly
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(260.dp)
                        .clip(RoundedCornerShape(20.dp))
                        .background(AyahZenColors.PureBlack)
                        .border(1.dp, AyahZenColors.SubtleDarkBorder, RoundedCornerShape(20.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    if (page.isCircularImage) {
                        Image(
                            painter = painterResource(id = page.drawableRes),
                            contentDescription = page.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(220.dp)
                                .clip(CircleShape)
                        )
                    } else {
                        Image(
                            painter = painterResource(id = page.drawableRes),
                            contentDescription = page.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    }
                }

                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text(
                            text = page.indexLabel,
                            style = AyahZenTypography.monoTabular,
                            color = AyahZenColors.SignalRed
                        )
                        Text(
                            text = "// ${page.tag}",
                            style = AyahZenTypography.dotLabel,
                            color = AyahZenColors.ConcreteGray
                        )
                    }
                    Text(
                        text = page.title,
                        style = MaterialTheme.typography.displayMedium.copy(fontWeight = FontWeight.Bold),
                        color = AyahZenColors.OffWhite
                    )
                    Text(
                        text = page.description,
                        style = MaterialTheme.typography.bodyLarge,
                        color = AyahZenColors.ConcreteGray
                    )
                }
            }
        }

        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
            DotMatrixDivider()
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    repeat(pages.size) { index ->
                        val active = pagerState.currentPage == index
                        Box(
                            modifier = Modifier
                                .width(if (active) 24.dp else 8.dp)
                                .height(8.dp)
                                .clip(CircleShape)
                                .background(
                                    if (active) AyahZenColors.SignalRed
                                    else AyahZenColors.StrongDarkBorder
                                )
                        )
                    }
                }

                val isLast = pagerState.currentPage == pages.lastIndex
                AyahZenButton(
                    text = if (isLast) "Enter AyahZen" else "Continue",
                    onClick = {
                        if (isLast) {
                            onComplete()
                        } else {
                            scope.launch {
                                pagerState.animateScrollToPage(pagerState.currentPage + 1)
                            }
                        }
                    },
                    style = if (isLast) AyahZenButtonStyle.ACCENT_RED else AyahZenButtonStyle.PRIMARY,
                    testTag = "onboarding_next_button"
                )
            }
        }
    }
}
