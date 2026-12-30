import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../theme.dart';
import '../widgets/app_card.dart';
import 'labeled_value.dart';
import 'salary.dart';
import 'salary_store.dart';
import 'streak_badge.dart';
import 'withdraw_sheet.dart';

const _months = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

class ProgressCard extends StatelessWidget {
  const ProgressCard({required this.store, super.key});

  final SalaryStore store;

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    final month = store.month;
    final now = store.now;
    final today = month.days
        .where((d) => d.isOn(now))
        .fold(0, (sum, d) => sum + month.earnedOn(d, now));
    return AppCard(
      icon: LucideIcons.wallet,
      title: _months[now.month - 1],
      subtitle: 'До налогов',
      trailing: StreakBadge(store: store),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const SizedBox(height: 8),
          Center(
            child: SizedBox.square(
              dimension: 220,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  CircularProgressIndicator(
                    value: store.progress,
                    strokeWidth: 14,
                    strokeCap: StrokeCap.round,
                    color: AppColors.primary,
                    backgroundColor: AppColors.primaryLight,
                    semanticsLabel: 'Заработано за месяц',
                  ),
                  Padding(
                    padding: const EdgeInsets.all(28),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text('Заработано', style: text.muted),
                        FittedBox(
                          child: Text(
                            money(store.earned, tiyn: true),
                            style: text.h3.copyWith(
                              fontFeatures: const [
                                FontFeature.tabularFigures(),
                              ],
                            ),
                          ),
                        ),
                        Text('из ${money(month.salary)}', style: text.muted),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 20),
          LabeledValue('Сегодня', '+${money(today)}'),
          LabeledValue(
            'Отработано',
            '${month.worked(now).inHours} из ${month.norm.inHours} ч',
          ),
          LabeledValue('Уже выведено', money(store.withdrawn)),
          LabeledValue(
            'Доступно (до ${month.advancePercent}% заработанного)',
            money(store.available),
          ),
          const SizedBox(height: 12),
          ShadButton(
            height: 44,
            leading: const Icon(LucideIcons.banknoteArrowDown, size: 18),
            enabled: store.canWithdraw,
            onPressed: () => withdraw(context, store),
            child: const Text('Вывести'),
          ),
        ],
      ),
    );
  }
}
