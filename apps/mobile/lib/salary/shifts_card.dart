import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../theme.dart';
import '../widgets/app_card.dart';
import 'salary.dart';
import 'salary_store.dart';

class ShiftsCard extends StatelessWidget {
  const ShiftsCard({required this.store, super.key});

  final SalaryStore store;

  @override
  Widget build(BuildContext context) {
    final days = store.month.days;
    return AppCard(
      icon: LucideIcons.calendarDays,
      title: 'Смены',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [for (final day in days) _Shift(day, store.now)],
          ),
          const SizedBox(height: 12),
          Text(
            '✓ вовремя   ! опоздание   × пропуск',
            style: ShadTheme.of(context).textTheme.muted,
          ),
        ],
      ),
    );
  }
}

class _Shift extends StatelessWidget {
  const _Shift(this.day, this.now);

  final WorkDay day;
  final DateTime now;

  @override
  Widget build(BuildContext context) {
    final (mark, background, color) = switch (day) {
      _ when day.start.isAfter(now) => (
        '',
        AppColors.surfaceMuted,
        AppColors.textSecondary,
      ),
      WorkDay(checkIn: null) => ('×', AppColors.surface, AppColors.danger),
      WorkDay(isLate: true) => ('!', AppColors.surface, AppColors.danger),
      _ => ('✓', AppColors.primaryLight, AppColors.primary),
    };
    return Container(
      width: 40,
      height: 44,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: day.isOn(now) ? AppColors.primary : AppColors.border,
          width: day.isOn(now) ? 2 : 1,
        ),
      ),
      child: Text(
        mark.isEmpty ? '${day.start.day}' : '${day.start.day}\n$mark',
        textAlign: TextAlign.center,
        style: ShadTheme.of(context).textTheme.small
            .copyWith(fontSize: 12, height: 1.3, color: color),
      ),
    );
  }
}
