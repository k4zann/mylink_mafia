import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../theme.dart';
import '../widgets/app_card.dart';
import '../widgets/top_bar.dart';
import 'history_card.dart';
import 'milestones_card.dart';
import 'mylink_card.dart';
import 'progress_card.dart';
import 'salary_store.dart';
import 'shifts_card.dart';

/// Full salary details. Open it only after an unlock.
class SalaryPage extends StatefulWidget {
  const SalaryPage({required this.store, super.key});

  final SalaryStore store;

  @override
  State<SalaryPage> createState() => _SalaryPageState();
}

class _SalaryPageState extends State<SalaryPage> {
  // Leaving the app locks the salary again.
  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(
      onPause: () => Navigator.of(context).popUntil((route) => route.isFirst),
    );
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final store = widget.store;
    return Scaffold(
      backgroundColor: AppColors.background,
      body: Column(
        children: [
          TopBar(
            child: NavigationToolbar(
              leading: IconButton(
                tooltip: 'Назад',
                icon: const Icon(LucideIcons.chevronLeft),
                onPressed: () => Navigator.of(context).pop(),
              ),
              middle: Text(
                'Зарплата',
                style: ShadTheme.of(context).textTheme.large,
              ),
            ),
          ),
          Expanded(
            child: ListenableBuilder(
              listenable: store,
              builder: (context, _) => ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  if (store.isStale && !store.isBusy) ...[
                    AppCard(
                      icon: LucideIcons.wifiOff,
                      color: AppColors.danger,
                      tileColor: AppColors.dangerLight,
                      title: 'Не удалось обновить',
                      subtitle: 'Данные могли устареть',
                      child: ShadButton.secondary(
                        height: 44,
                        onPressed: store.load,
                        child: const Text('Повторить'),
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  ProgressCard(store: store),
                  const SizedBox(height: 12),
                  if (store.card case final card?) ...[
                    MyLinkCard(store: store, card: card),
                    const SizedBox(height: 12),
                  ],
                  MilestonesCard(progress: store.progress),
                  const SizedBox(height: 12),
                  ShiftsCard(store: store),
                  const SizedBox(height: 12),
                  HistoryCard(withdrawals: store.withdrawals),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
