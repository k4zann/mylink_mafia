import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

/// MyLink design tokens.
abstract final class AppColors {
  static const brand50 = Color(0xFFEEF4FF);
  static const brand500 = Color(0xFF2F6BFF);
  static const brand700 = Color(0xFF1F47B3);
  static const surface = Color(0xFFFFFFFF);
  static const surfaceMuted = Color(0xFFF5F7FA);
  static const textPrimary = Color(0xFF12161F);
  static const textSecondary = Color(0xFF5A6274);
  static const border = Color(0xFFDFE3EA);
  static const danger = Color(0xFFD92D20);
  static const success = Color(0xFF12805C);
}

final _text = ShadTextTheme(family: 'Manrope');

final appTheme = ShadThemeData(
  radius: BorderRadius.circular(8),
  textTheme: _text.copyWith(
    small: _text.small.copyWith(fontWeight: FontWeight.w600),
    muted: _text.muted.copyWith(color: AppColors.textSecondary),
  ),
  colorScheme: const ShadColorScheme(
    background: AppColors.surfaceMuted,
    foreground: AppColors.textPrimary,
    card: AppColors.surface,
    cardForeground: AppColors.textPrimary,
    popover: AppColors.surface,
    popoverForeground: AppColors.textPrimary,
    primary: AppColors.brand500,
    primaryForeground: AppColors.surface,
    secondary: AppColors.brand50,
    secondaryForeground: AppColors.brand700,
    muted: AppColors.surfaceMuted,
    mutedForeground: AppColors.textSecondary,
    accent: AppColors.brand50,
    accentForeground: AppColors.brand700,
    destructive: AppColors.danger,
    destructiveForeground: AppColors.surface,
    border: AppColors.border,
    input: AppColors.border,
    ring: AppColors.brand500,
    selection: AppColors.brand50,
  ),
);
