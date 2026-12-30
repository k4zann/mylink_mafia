import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import 'home_card.dart';
import 'salary.dart';
import 'salary_page.dart';
import 'salary_store.dart';
import 'theme.dart';
import 'withdraw_sheet.dart';

class HomePage extends StatelessWidget {
  const HomePage({required this.store, super.key});

  final SalaryStore store;

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: AppColors.surfaceMuted,
    bottomNavigationBar: const _TabBar(),
    body: SafeArea(
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const _Header(),
          const SizedBox(height: 16),
          _SalaryCard(store: store),
          const SizedBox(height: 12),
          const _AttendanceCard(),
          const SizedBox(height: 12),
          const _ServicesCard(),
          const SizedBox(height: 12),
          const _TasksCard(),
          const SizedBox(height: 12),
          const _NewsCard(),
        ],
      ),
    ),
  );
}

class _SalaryCard extends StatelessWidget {
  const _SalaryCard({required this.store});

  final SalaryStore store;

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) => HomeCard(
        icon: LucideIcons.wallet,
        title: 'Заработано в декабре',
        trailing: StreakBadge(store: store),
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute<void>(builder: (_) => SalaryPage(store: store)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Text(
                money(store.earned, tiyn: true),
                style: text.h1.copyWith(
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ),
            const SizedBox(height: 12),
            ShadProgress(
              value: store.progress,
              minHeight: 10,
              semanticsLabel: 'Заработано за месяц',
            ),
            const SizedBox(height: 8),
            Text(
              '${(store.progress * 100).floor()}% из ${money(store.month.salary)}',
              style: text.muted,
            ),
            const SizedBox(height: 16),
            ShadButton(
              height: 48,
              leading: const Icon(LucideIcons.banknoteArrowDown, size: 18),
              enabled: store.available >= 100,
              onPressed: () => withdraw(context, store),
              child: Text('Вывести до ${money(store.available)}'),
            ),
          ],
        ),
      ),
    );
  }
}

class StreakBadge extends StatelessWidget {
  const StreakBadge({required this.store, super.key});

  final SalaryStore store;

  @override
  Widget build(BuildContext context) => Semantics(
    label: 'Смен подряд без опозданий',
    child: ShadBadge.secondary(
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(LucideIcons.flame, size: 14, color: AppColors.brand700),
          const SizedBox(width: 4),
          Text('${store.month.streak(store.now)}'),
        ],
      ),
    ),
  );
}

// Everything below is hardcoded and does not react to taps.

class _Header extends StatelessWidget {
  const _Header();

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return Row(
      children: [
        Container(
          width: 44,
          height: 44,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColors.brand500,
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(
            'АС',
            style: text.small.copyWith(color: AppColors.surface),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Алия Сериккызы', style: text.large),
              Text('Вторник, 22 декабря', style: text.muted),
            ],
          ),
        ),
        const Icon(LucideIcons.bell, color: AppColors.textSecondary),
      ],
    );
  }
}

class _AttendanceCard extends StatelessWidget {
  const _AttendanceCard();

  @override
  Widget build(BuildContext context) => const HomeCard(
    icon: LucideIcons.clock,
    title: 'Рабочий день',
    child: Row(
      children: [
        Expanded(child: _Fact('Приход', '08:57')),
        Expanded(child: _Fact('Уход', '—')),
        Expanded(child: _Fact('График', '09:00–18:00')),
      ],
    ),
  );
}

class _Fact extends StatelessWidget {
  const _Fact(this.label, this.value);

  final String label, value;

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: text.muted),
        Text(value, style: text.small),
      ],
    );
  }
}

class _ServicesCard extends StatelessWidget {
  const _ServicesCard();

  static const _services = [
    (LucideIcons.fileText, 'Заявки'),
    (LucideIcons.plane, 'Отпуска'),
    (LucideIcons.graduationCap, 'Обучение'),
    (LucideIcons.users, 'Команда'),
  ];

  @override
  Widget build(BuildContext context) => HomeCard(
    icon: LucideIcons.layoutGrid,
    title: 'Сервисы',
    child: Row(
      children: [
        for (final (icon, label) in _services)
          Expanded(
            child: Column(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: AppColors.brand50,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Icon(icon, size: 22, color: AppColors.brand700),
                ),
                const SizedBox(height: 6),
                Text(
                  label,
                  style: ShadTheme.of(context).textTheme.muted
                      .copyWith(fontSize: 12),
                ),
              ],
            ),
          ),
      ],
    ),
  );
}

class _TasksCard extends StatelessWidget {
  const _TasksCard();

  @override
  Widget build(BuildContext context) => HomeCard(
    icon: LucideIcons.listChecks,
    title: 'Мои задачи',
    trailing: const ShadBadge.destructive(child: Text('2')),
    child: Text(
      'Подписать документ и пройти курс по безопасности',
      style: ShadTheme.of(context).textTheme.muted,
    ),
  );
}

class _NewsCard extends StatelessWidget {
  const _NewsCard();

  @override
  Widget build(BuildContext context) => HomeCard(
    icon: LucideIcons.newspaper,
    title: 'Новости',
    trailing: const ShadBadge.secondary(child: Text('Новое')),
    child: Text(
      'График работы в новогодние праздники',
      style: ShadTheme.of(context).textTheme.muted,
    ),
  );
}

class _TabBar extends StatelessWidget {
  const _TabBar();

  static const _tabs = [
    (LucideIcons.house, 'Главная'),
    (LucideIcons.calendarDays, 'Календарь'),
    (LucideIcons.messageCircle, 'Чаты'),
    (LucideIcons.user, 'Профиль'),
  ];

  @override
  Widget build(BuildContext context) => Container(
    decoration: const BoxDecoration(
      color: AppColors.surface,
      border: Border(top: BorderSide(color: AppColors.border)),
    ),
    child: SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          children: [
            for (final (i, (icon, label)) in _tabs.indexed)
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      icon,
                      size: 22,
                      color: i == 0
                          ? AppColors.brand500
                          : AppColors.textSecondary,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      label,
                      style: ShadTheme.of(context).textTheme.muted.copyWith(
                        fontSize: 11,
                        color: i == 0 ? AppColors.brand500 : null,
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    ),
  );
}
