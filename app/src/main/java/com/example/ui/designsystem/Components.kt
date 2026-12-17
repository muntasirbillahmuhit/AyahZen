package com.example.ui.designsystem

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandHorizontally
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.example.ui.theme.AyahZenThemeTokens
import com.example.ui.theme.AyahZenTypography

enum class AyahZenButtonStyle {
    PRIMARY,
    OUTLINED,
    ACCENT_RED,
    GHOST
}

@Composable
fun AyahZenButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    style: AyahZenButtonStyle = AyahZenButtonStyle.PRIMARY,
    leadingIcon: ImageVector? = null,
    enabled: Boolean = true,
    testTag: String? = null
) {
    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (isPressed) 0.97f else 1f,
        animationSpec = spring(stiffness = Spring.StiffnessMediumLow),
        label = "btnScale"
    )
    val tokens = AyahZenThemeTokens.colors

    val containerColor = when (style) {
        AyahZenButtonStyle.PRIMARY -> MaterialTheme.colorScheme.primary
        AyahZenButtonStyle.ACCENT_RED -> tokens.signalRed
        AyahZenButtonStyle.OUTLINED, AyahZenButtonStyle.GHOST -> Color.Transparent
    }
    val contentColor = when (style) {
        AyahZenButtonStyle.PRIMARY -> MaterialTheme.colorScheme.onPrimary
        AyahZenButtonStyle.ACCENT_RED -> Color.White
        AyahZenButtonStyle.OUTLINED, AyahZenButtonStyle.GHOST -> MaterialTheme.colorScheme.onBackground
    }
    val border = when (style) {
        AyahZenButtonStyle.OUTLINED -> BorderStroke(1.dp, tokens.borderStrong)
        else -> null
    }

    val appliedModifier = modifier
        .scale(scale)
        .defaultMinSize(minHeight = 48.dp)
        .let { if (testTag != null) it.testTag(testTag) else it }

    Button(
        onClick = onClick,
        enabled = enabled,
        interactionSource = interactionSource,
        modifier = appliedModifier,
        shape = RoundedCornerShape(14.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = containerColor,
            contentColor = contentColor,
            disabledContainerColor = MaterialTheme.colorScheme.surfaceVariant,
            disabledContentColor = MaterialTheme.colorScheme.onSurfaceVariant
        ),
        border = border,
        elevation = ButtonDefaults.buttonElevation(0.dp, 0.dp, 0.dp, 0.dp, 0.dp),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 12.dp)
    ) {
        if (leadingIcon != null) {
            Icon(
                imageVector = leadingIcon,
                contentDescription = null,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
        }
        Text(
            text = text.uppercase(),
            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
fun AyahZenCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    highlighted: Boolean = false,
    accentBorder: Boolean = false,
    containerColor: Color = MaterialTheme.colorScheme.surface,
    cornerRadius: Dp = 18.dp,
    contentPadding: PaddingValues = PaddingValues(18.dp),
    content: @Composable ColumnScope.() -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    val borderColor = when {
        accentBorder -> tokens.signalRed
        highlighted -> MaterialTheme.colorScheme.onBackground.copy(alpha = 0.55f)
        else -> tokens.borderSubtle
    }
    val shape = RoundedCornerShape(cornerRadius)

    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (onClick != null && isPressed) 0.985f else 1f,
        animationSpec = spring(stiffness = Spring.StiffnessMediumLow),
        label = "cardScale"
    )

    Surface(
        modifier = modifier
            .scale(scale)
            .clip(shape)
            .let {
                if (onClick != null) {
                    it.clickable(
                        interactionSource = interactionSource,
                        indication = LocalIndication.current,
                        onClick = onClick
                    )
                } else it
            },
        shape = shape,
        color = containerColor,
        border = BorderStroke(1.dp, borderColor),
        tonalElevation = 0.dp,
        shadowElevation = 0.dp
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(contentPadding),
            content = content
        )
    }
}

@Composable
fun AyahZenTopBar(
    title: String,
    subtitle: String? = null,
    onBackClick: (() -> Unit)? = null,
    trailingAction: (@Composable () -> Unit)? = null
) {
    val tokens = AyahZenThemeTokens.colors
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.background)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
            ) {
                AnimatedVisibility(
                    visible = onBackClick != null,
                    enter = fadeIn(tween(200)) + expandHorizontally(tween(220, easing = FastOutSlowInEasing)),
                    exit = fadeOut(tween(150)) + shrinkHorizontally(tween(180, easing = FastOutSlowInEasing))
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = Modifier
                                .size(48.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .border(1.dp, tokens.borderSubtle, RoundedCornerShape(12.dp))
                                .clickable(onClick = { onBackClick?.invoke() })
                                .testTag("topbar_back_button"),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = AyahZenIcons.Back,
                                contentDescription = "Back",
                                tint = MaterialTheme.colorScheme.onBackground,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                        Spacer(modifier = Modifier.width(12.dp))
                    }
                }
                AnimatedContent(
                    targetState = title to subtitle,
                    transitionSpec = {
                        (fadeIn(tween(220)) + slideInVertically(tween(220)) { it / 5 }) togetherWith
                            (fadeOut(tween(140)) + slideOutVertically(tween(140)) { -it / 5 })
                    },
                    label = "topBarTitleTransition",
                    modifier = Modifier.weight(1f)
                ) { (currentTitle, currentSubtitle) ->
                    Column(modifier = Modifier.fillMaxWidth()) {
                        if (!currentSubtitle.isNullOrBlank()) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(6.dp)
                                        .clip(CircleShape)
                                        .background(tokens.signalRed)
                                )
                                Text(
                                    text = currentSubtitle.uppercase(),
                                    style = AyahZenTypography.dotLabel,
                                    color = tokens.textMuted,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Spacer(modifier = Modifier.height(2.dp))
                        }
                        Text(
                            text = currentTitle,
                            style = MaterialTheme.typography.headlineSmall,
                            color = MaterialTheme.colorScheme.onBackground,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
            if (trailingAction != null) {
                Spacer(modifier = Modifier.width(8.dp))
                trailingAction()
            }
        }
        DotMatrixDivider()
    }
}

data class AyahZenNavItem(
    val route: String,
    val label: String,
    val icon: ImageVector,
    val testTag: String
)

@Composable
fun AyahZenBottomBar(
    items: List<AyahZenNavItem>,
    selectedRoute: String,
    onSelect: (String) -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    Surface(
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, tokens.borderSubtle),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .windowInsetsPadding(WindowInsets.navigationBars)
                .padding(horizontal = 8.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically
        ) {
            items.forEach { item ->
                val isSelected = selectedRoute == item.route
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .defaultMinSize(minHeight = 48.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .clickable { onSelect(item.route) }
                        .padding(vertical = 6.dp)
                        .testTag(item.testTag),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Box(contentAlignment = Alignment.TopEnd) {
                        Icon(
                            imageVector = item.icon,
                            contentDescription = item.label,
                            tint = if (isSelected) MaterialTheme.colorScheme.onBackground else tokens.textMuted,
                            modifier = Modifier.size(22.dp)
                        )
                        if (isSelected) {
                            Box(
                                modifier = Modifier
                                    .offset(x = 4.dp, y = (-2).dp)
                                    .size(6.dp)
                                    .clip(CircleShape)
                                    .background(tokens.signalRed)
                            )
                        }
                    }
                    Text(
                        text = item.label.uppercase(),
                        style = MaterialTheme.typography.labelSmall,
                        color = if (isSelected) MaterialTheme.colorScheme.onBackground else tokens.textMuted,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    }
}

@Composable
fun AyahZenNavigationRail(
    items: List<AyahZenNavItem>,
    selectedRoute: String,
    onSelect: (String) -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    Surface(
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, tokens.borderSubtle),
        modifier = Modifier.fillMaxHeight()
    ) {
        Column(
            modifier = Modifier
                .width(88.dp)
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(vertical = 16.dp, horizontal = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            AyahZenLogoMark(modifier = Modifier.size(34.dp))
            Spacer(modifier = Modifier.height(12.dp))
            items.forEach { item ->
                val isSelected = selectedRoute == item.route
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .defaultMinSize(minHeight = 52.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(
                            if (isSelected) MaterialTheme.colorScheme.surfaceVariant else Color.Transparent
                        )
                        .clickable { onSelect(item.route) }
                        .padding(vertical = 8.dp)
                        .testTag(item.testTag),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Box(contentAlignment = Alignment.TopEnd) {
                        Icon(
                            imageVector = item.icon,
                            contentDescription = item.label,
                            tint = if (isSelected) MaterialTheme.colorScheme.onBackground else tokens.textMuted,
                            modifier = Modifier.size(22.dp)
                        )
                        if (isSelected) {
                            Box(
                                modifier = Modifier
                                    .offset(x = 4.dp, y = (-2).dp)
                                    .size(6.dp)
                                    .clip(CircleShape)
                                    .background(tokens.signalRed)
                            )
                        }
                    }
                    Text(
                        text = item.label.uppercase(),
                        style = MaterialTheme.typography.labelSmall,
                        color = if (isSelected) MaterialTheme.colorScheme.onBackground else tokens.textMuted
                    )
                }
            }
        }
    }
}

@Composable
fun AyahZenDialog(
    title: String,
    subtitle: String? = null,
    onDismissRequest: () -> Unit,
    confirmText: String? = null,
    onConfirm: (() -> Unit)? = null,
    dismissText: String = "Close",
    content: @Composable ColumnScope.() -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    Dialog(onDismissRequest = onDismissRequest) {
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, tokens.borderStrong),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(22.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        if (!subtitle.isNullOrBlank()) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(6.dp)
                                        .clip(CircleShape)
                                        .background(tokens.signalRed)
                                )
                                Text(
                                    text = subtitle.uppercase(),
                                    style = AyahZenTypography.dotLabel,
                                    color = tokens.textMuted
                                )
                            }
                            Spacer(modifier = Modifier.height(4.dp))
                        }
                        Text(
                            text = title,
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                    }
                    IconButton(
                        onClick = onDismissRequest,
                        modifier = Modifier.size(48.dp)
                    ) {
                        Icon(
                            imageVector = AyahZenIcons.Close,
                            contentDescription = "Close dialog",
                            tint = tokens.textMuted
                        )
                    }
                }
                DotMatrixDivider()
                content()
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.End)
                ) {
                    AyahZenButton(
                        text = dismissText,
                        onClick = onDismissRequest,
                        style = AyahZenButtonStyle.OUTLINED
                    )
                    if (confirmText != null && onConfirm != null) {
                        AyahZenButton(
                            text = confirmText,
                            onClick = onConfirm,
                            style = AyahZenButtonStyle.ACCENT_RED
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun DotMatrixDivider(
    modifier: Modifier = Modifier,
    dotSpacingDp: Dp = 6.dp
) {
    val dotColor = AyahZenThemeTokens.colors.borderSubtle
    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .height(2.dp)
    ) {
        val step = dotSpacingDp.toPx()
        var x = 0f
        val y = size.height / 2f
        while (x < size.width) {
            drawCircle(
                color = dotColor,
                radius = 0.85.dp.toPx(),
                center = Offset(x, y)
            )
            x += step
        }
    }
}

@Composable
fun DotMatrixBadge(
    text: String,
    accentRed: Boolean = false,
    modifier: Modifier = Modifier
) {
    val tokens = AyahZenThemeTokens.colors
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(8.dp),
        color = if (accentRed) tokens.signalRedContainer else MaterialTheme.colorScheme.surfaceVariant,
        border = BorderStroke(
            1.dp,
            if (accentRed) tokens.signalRed.copy(alpha = 0.65f) else tokens.borderSubtle
        )
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(5.dp)
                    .clip(CircleShape)
                    .background(if (accentRed) tokens.signalRed else MaterialTheme.colorScheme.onSurface)
            )
            Text(
                text = text.uppercase(),
                style = MaterialTheme.typography.labelSmall,
                color = if (accentRed) tokens.signalRed else MaterialTheme.colorScheme.onSurface
            )
        }
    }
}

@Composable
fun DotMatrixProgressBar(
    progress: Float,
    modifier: Modifier = Modifier,
    segments: Int = 20
) {
    val tokens = AyahZenThemeTokens.colors
    val activeColor = tokens.signalRed
    val inactiveColor = tokens.borderSubtle
    val clamped = progress.coerceIn(0f, 1f)
    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .height(10.dp)
    ) {
        val gap = 4.dp.toPx()
        val segWidth = (size.width - gap * (segments - 1)) / segments
        val activeCount = (clamped * segments).toInt()
        for (i in 0 until segments) {
            val left = i * (segWidth + gap)
            drawRoundRect(
                color = if (i < activeCount) activeColor else inactiveColor,
                topLeft = Offset(left, 2.dp.toPx()),
                size = androidx.compose.ui.geometry.Size(segWidth, size.height - 4.dp.toPx()),
                cornerRadius = androidx.compose.ui.geometry.CornerRadius(2.dp.toPx(), 2.dp.toPx())
            )
        }
    }
}

@Composable
fun AyahZenLoadingIndicator(
    label: String = "SYNCHRONIZING",
    modifier: Modifier = Modifier
) {
    val tokens = AyahZenThemeTokens.colors
    Column(
        modifier = modifier.padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        CircularProgressIndicator(
            color = tokens.signalRed,
            trackColor = tokens.borderSubtle,
            strokeWidth = 2.dp,
            modifier = Modifier.size(32.dp)
        )
        Text(
            text = label.uppercase(),
            style = AyahZenTypography.dotLabel,
            color = tokens.textMuted
        )
    }
}

@Composable
fun AyahZenTextField(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    modifier: Modifier = Modifier,
    label: String? = null,
    leadingIcon: ImageVector? = null,
    trailingIcon: (@Composable () -> Unit)? = null,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    testTag: String? = null
) {
    val tokens = AyahZenThemeTokens.colors
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        modifier = modifier
            .fillMaxWidth()
            .let { if (testTag != null) it.testTag(testTag) else it },
        label = label?.let { { Text(it, style = MaterialTheme.typography.labelMedium) } },
        placeholder = { Text(placeholder, color = tokens.textMuted) },
        leadingIcon = leadingIcon?.let {
            { Icon(imageVector = it, contentDescription = null, tint = tokens.textMuted) }
        },
        trailingIcon = trailingIcon,
        singleLine = true,
        shape = RoundedCornerShape(14.dp),
        keyboardOptions = keyboardOptions,
        keyboardActions = keyboardActions,
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = MaterialTheme.colorScheme.onBackground,
            unfocusedBorderColor = tokens.borderSubtle,
            focusedContainerColor = MaterialTheme.colorScheme.surface,
            unfocusedContainerColor = MaterialTheme.colorScheme.surface,
            cursorColor = tokens.signalRed
        )
    )
}
