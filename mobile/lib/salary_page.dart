import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import 'home_card.dart';
import 'home_page.dart';
import 'salary.dart';
import 'salary_store.dart';
import 'theme.dart';
import 'withdraw_sheet.dart';

class SalaryPage extends StatelessWidget {
  const SalaryPage({required this.store, super.key});

  final SalaryStore store;

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: AppColors.surfaceMuted,
    appBar: AppBar(
      backgroundColor: AppColors.surfaceMuted,
      foregroundColor: AppColors.textPrimary,
      surfaceTintColor: Colors.transparent,
      title: Text('Зарплата', style: ShadTheme.of(context).textTheme.large),
    ),
    body: SafeArea(
      child: ListenableBuilder(
        listenable: store,
        builder: (context, _) => ListView(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
          children: [
            _ProgressCard(store: store),
            const SizedBox(height: 12),
            _MyLinkCard(store: store),
            const SizedBox(height: 12),
            _MilestonesCard(progress: store.progress),
            const SizedBox(height: 12),
            _ShiftsCard(store: store),
            const SizedBox(height: 12),
            _HistoryCard(withdrawals: store.withdrawals),
          ],
        ),
      ),
    ),
  );
}

class _ProgressCard extends StatelessWidget {
  const _ProgressCard({required this.store});

  final SalaryStore store;

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    final month = store.month;
    final now = store.now;
    final today = month.days
        .where((d) => d.isOn(now))
        .fold(0, (sum, d) => sum + month.earnedOn(d, now));
    return HomeCard(
      icon: LucideIcons.wallet,
      title: 'Декабрь, до налогов',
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
                    color: AppColors.brand500,
                    backgroundColor: AppColors.brand50,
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
          _Line('Сегодня', '+${money(today)}'),
          _Line(
            'Отработано',
            '${month.worked(now).inHours} из ${month.norm.inHours} ч',
          ),
          _Line('Уже выведено', money(store.withdrawn)),
          _Line(
            'Доступно (до ${month.advancePercent}% заработанного)',
            money(store.available),
          ),
          const SizedBox(height: 12),
          ShadButton(
            height: 48,
            leading: const Icon(LucideIcons.banknoteArrowDown, size: 18),
            enabled: store.available >= 100,
            onPressed: () => withdraw(context, store),
            child: const Text('Вывести'),
          ),
        ],
      ),
    );
  }
}

class _Line extends StatelessWidget {
  const _Line(this.label, this.value);

  final String label, value;

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Expanded(child: Text(label, style: text.muted)),
          const SizedBox(width: 8),
          Text(value, style: text.small),
        ],
      ),
    );
  }
}

class _MyLinkCard extends StatelessWidget {
  const _MyLinkCard({required this.store});

  final SalaryStore store;

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    final wallet = Theme.of(context).platform == TargetPlatform.iOS
        ? 'Apple Pay'
        : 'Google Pay';
    return HomeCard(
      icon: LucideIcons.creditCard,
      title: 'Карта MyLink',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            height: 180,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [AppColors.brand500, AppColors.brand700],
              ),
              borderRadius: BorderRadius.circular(16),
            ),
            child: DefaultTextStyle(
              style: text.small.copyWith(color: AppColors.surface),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Expanded(child: Text('MyLink')),
                      Icon(LucideIcons.nfc, color: AppColors.surface),
                    ],
                  ),
                  const Spacer(),
                  const Text('Баланс'),
                  Text(
                    money(store.cardBalance),
                    style: text.h2.copyWith(color: AppColors.surface),
                  ),
                  const Spacer(),
                  const Text('•• 2027   АЛИЯ СЕРИККЫЗЫ'),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          ShadButton.outline(
            height: 48,
            enabled: !store.cardInWallet,
            leading: Icon(
              store.cardInWallet ? LucideIcons.check : LucideIcons.plus,
              size: 18,
            ),
            onPressed: () {
              store.addCardToWallet();
              ShadToaster.of(context).show(
                ShadToast(
                  title: Text('Карта добавлена в $wallet'),
                  description: const Text('Демо: реальная карта не выпущена'),
                ),
              );
            },
            child: Text(
              store.cardInWallet ? 'Добавлена в $wallet' : 'Добавить в $wallet',
            ),
          ),
        ],
      ),
    );
  }
}

class _MilestonesCard extends StatelessWidget {
  const _MilestonesCard({required this.progress});

  final double progress;

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return HomeCard(
      icon: LucideIcons.trophy,
      title: 'Цели месяца',
      child: Row(
        children: [
          for (final goal in const [25, 50, 75, 100])
            Expanded(
              child: Semantics(
                label: progress * 100 >= goal ? 'Достигнуто' : 'Впереди',
                child: Column(
                  children: [
                    CircleAvatar(
                      radius: 24,
                      backgroundColor: progress * 100 >= goal
                          ? AppColors.brand500
                          : AppColors.surfaceMuted,
                      child: Icon(
                        progress * 100 >= goal
                            ? LucideIcons.trophy
                            : LucideIcons.lock,
                        size: 20,
                        color: progress * 100 >= goal
                            ? AppColors.surface
                            : AppColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text('$goal%', style: text.small),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ShiftsCard extends StatelessWidget {
  const _ShiftsCard({required this.store});

  final SalaryStore store;

  @override
  Widget build(BuildContext context) {
    final days = store.month.days;
    return HomeCard(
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
      _ => ('✓', AppColors.brand50, AppColors.brand700),
    };
    return Container(
      width: 40,
      height: 44,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: day.isOn(now) ? AppColors.brand500 : AppColors.border,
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

class _HistoryCard extends StatelessWidget {
  const _HistoryCard({required this.withdrawals});

  final List<Withdrawal> withdrawals;

  @override
  Widget build(BuildContext context) => HomeCard(
    icon: LucideIcons.history,
    title: 'История выводов',
    child: Column(
      children: [
        for (final w in withdrawals)
          _Line(
            '${w.at.day}.${w.at.month}  '
            '${w.toMyLinkCard ? 'Карта MyLink' : 'Карта банка •• 4821'}',
            money(w.amount),
          ),
      ],
    ),
  );
}
