import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../salary/salary_page.dart';
import '../salary/salary_store.dart';
import '../salary/streak_badge.dart';
import '../salary/unlock.dart';
import '../widgets/app_card.dart';

/// Shows progress without any amount. The amount opens after [unlock].
class SalaryCard extends StatefulWidget {
  const SalaryCard({required this.store, required this.unlock, super.key});

  final SalaryStore store;
  final Unlock unlock;

  @override
  State<SalaryCard> createState() => _SalaryCardState();
}

class _SalaryCardState extends State<SalaryCard> {
  bool _isUnlocking = false;

  Future<void> _open() async {
    if (_isUnlocking) return;
    _isUnlocking = true;
    try {
      final isUnlocked = await widget.unlock(context);
      if (!isUnlocked || !mounted) return;
      await Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) => SalaryPage(store: widget.store),
        ),
      );
    } finally {
      _isUnlocking = false;
    }
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: widget.store,
    builder: (context, _) {
      final text = ShadTheme.of(context).textTheme;
      final store = widget.store;
      final isLoaded = store.isLoaded;
      final isFailed = !isLoaded && !store.isBusy;
      return AppCard(
        icon: LucideIcons.wallet,
        title: 'Зарплата',
        subtitle: isLoaded
            ? 'Отработано ${(store.progress * 100).floor()}% месяца'
            : isFailed
            ? 'Не удалось загрузить'
            : 'Загрузка…',
        hasChevron: true,
        trailing: isLoaded ? StreakBadge(store: store) : null,
        onTap: isLoaded ? _open : null,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Semantics(
              label: 'Сумма скрыта',
              excludeSemantics: true,
              child: ImageFiltered(
                imageFilter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
                // Fixed digits: the real amount must not reach this screen.
                child: Text('000 000,00 ₸', style: text.h1),
              ),
            ),
            const SizedBox(height: 12),
            ShadProgress(
              value: isLoaded
                  ? store.progress
                  : isFailed
                  ? 0
                  : null,
              minHeight: 8,
              semanticsLabel: 'Отработано за месяц',
            ),
            const SizedBox(height: 12),
            ShadButton.secondary(
              height: 44,
              enabled: isLoaded || isFailed,
              leading: Icon(
                isFailed ? LucideIcons.refreshCw : LucideIcons.scanFace,
                size: 18,
              ),
              onPressed: isFailed ? store.load : _open,
              child: Text(isFailed ? 'Повторить' : 'Открыть по Face ID'),
            ),
          ],
        ),
      );
    },
  );
}
