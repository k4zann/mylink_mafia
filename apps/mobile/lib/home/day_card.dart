import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../theme.dart';
import '../widgets/app_card.dart';

/// Today's schedule and marks. The buttons are drawn but do nothing.
class DayCard extends StatelessWidget {
  const DayCard({super.key});

  @override
  Widget build(BuildContext context) => const AppCard(
    icon: LucideIcons.clock,
    color: AppColors.purple,
    tileColor: AppColors.purpleLight,
    title: demoDate,
    subtitle: demoSchedule,
    hasChevron: true,
    child: Column(
      spacing: 8,
      children: [
        Row(
          spacing: 8,
          children: [
            Expanded(
              child: _Mark(
                icon: LucideIcons.logIn,
                time: demoCheckIn,
                color: AppColors.primary,
              ),
            ),
            Expanded(
              child: _Mark(
                icon: LucideIcons.logOut,
                time: '—:—',
                color: AppColors.icon,
              ),
            ),
          ],
        ),
        _StaticButton(
          label: 'Завершить рабочий день',
          icon: LucideIcons.logOut,
          color: AppColors.surface,
          background: AppColors.primary,
        ),
        _StaticButton(
          label: 'Другие события',
          color: AppColors.primary,
          background: AppColors.primaryLight,
        ),
      ],
    ),
  );
}

class _Mark extends StatelessWidget {
  const _Mark({required this.icon, required this.time, required this.color});

  final IconData icon;
  final String time;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
    height: 38,
    padding: const EdgeInsets.symmetric(horizontal: 12),
    decoration: BoxDecoration(
      color: AppColors.surfaceMuted,
      border: Border.all(color: AppColors.border),
      borderRadius: BorderRadius.circular(8),
    ),
    child: Row(
      children: [
        Icon(icon, size: 18, color: color),
        const SizedBox(width: 8),
        Text(time, style: ShadTheme.of(context).textTheme.large),
      ],
    ),
  );
}

class _StaticButton extends StatelessWidget {
  const _StaticButton({
    required this.label,
    required this.color,
    required this.background,
    this.icon,
  });

  final String label;
  final IconData? icon;
  final Color color, background;

  @override
  Widget build(BuildContext context) => Container(
    height: 40,
    decoration: BoxDecoration(
      color: background,
      borderRadius: BorderRadius.circular(12),
    ),
    child: Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (icon != null) ...[
          Icon(icon, size: 18, color: color),
          const SizedBox(width: 8),
        ],
        Text(
          label,
          style: ShadTheme.of(context).textTheme.small
              .copyWith(fontSize: 16, color: color),
        ),
      ],
    ),
  );
}
