import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

/// MyLink Team colours, measured on screenshots of the app.
abstract final class AppColors {
  static const primary = Color(0xFF008EFF);
  static const primaryLight = Color(0xFFE0F2FF);
  static const background = Color(0xFFF3F4F9);
  static const surface = Color(0xFFFFFFFF);
  static const surfaceMuted = Color(0xFFFAFAFA);
  static const text = Color(0xFF000000);
  static const textSecondary = Color(0xFF5C5C5C);
  static const icon = Color(0xFFA1A1A1);
  static const border = Color(0xFFEDEDED);
  static const purple = Color(0xFF7C34C4);
  static const purpleLight = Color(0xFFF5EFFB);
  static const orange = Color(0xFFF57710);
  static const orangeLight = Color(0xFFFFF3E6);
  static const danger = Color(0xFFE22931);
  static const dangerLight = Color(0xFFFFEEEE);
}

// The system font, as in the app. An unknown name would not fall back to SF.
final _text = ShadTextTheme(
  family: defaultTargetPlatform == TargetPlatform.iOS
      ? 'CupertinoSystemText'
      : 'Roboto',
);

final appTheme = ShadThemeData(
  radius: BorderRadius.circular(12),
  textTheme: _text.copyWith(
    large: _text.large.copyWith(fontSize: 16, height: 1.3),
    small: _text.small.copyWith(fontWeight: FontWeight.w500),
    muted: _text.muted.copyWith(color: AppColors.textSecondary),
  ),
  colorScheme: const ShadColorScheme(
    background: AppColors.surface,
    foreground: AppColors.text,
    card: AppColors.surface,
    cardForeground: AppColors.text,
    popover: AppColors.surface,
    popoverForeground: AppColors.text,
    primary: AppColors.primary,
    primaryForeground: AppColors.surface,
    secondary: AppColors.primaryLight,
    secondaryForeground: AppColors.primary,
    muted: AppColors.surfaceMuted,
    mutedForeground: AppColors.textSecondary,
    accent: AppColors.primaryLight,
    accentForeground: AppColors.primary,
    destructive: AppColors.danger,
    destructiveForeground: AppColors.surface,
    border: AppColors.border,
    input: AppColors.border,
    ring: AppColors.primary,
    selection: AppColors.primaryLight,
  ),
);
