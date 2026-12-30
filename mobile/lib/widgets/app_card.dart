import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../theme.dart';

/// Every block on both screens. Without [onTap] it is a static mock.
class AppCard extends StatelessWidget {
  const AppCard({
    required this.icon,
    required this.title,
    required this.child,
    this.subtitle,
    this.color = AppColors.primary,
    this.tileColor = AppColors.primaryLight,
    this.trailing,
    this.hasChevron = false,
    this.onTap,
    super.key,
  });

  final IconData icon;
  final String title;
  final String? subtitle;
  final Color color, tileColor;
  final Widget child;
  final Widget? trailing;
  final bool hasChevron;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: ShadCard(
        width: double.infinity,
        padding: const EdgeInsets.all(12),
        radius: BorderRadius.circular(16),
        border: ShadBorder.none,
        shadows: const [],
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Container(
                  width: 32,
                  height: 40,
                  decoration: BoxDecoration(
                    color: tileColor,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Icon(icon, size: 18, color: color),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: text.large),
                      if (subtitle case final subtitle?)
                        Text(subtitle, style: text.muted),
                    ],
                  ),
                ),
                ?trailing,
                if (hasChevron)
                  const Icon(
                    LucideIcons.chevronRight,
                    size: 24,
                    color: AppColors.icon,
                  ),
              ],
            ),
            const SizedBox(height: 12),
            child,
          ],
        ),
      ),
    );
  }
}
