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
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    final store = widget.store;
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) => AppCard(
        icon: LucideIcons.wallet,
        title: 'Зарплата за декабрь',
        trailing: StreakBadge(store: store),
        onTap: _open,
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
              value: store.progress,
              minHeight: 10,
              semanticsLabel: 'Отработано за месяц',
            ),
            const SizedBox(height: 8),
            Text(
              'Отработано ${(store.progress * 100).floor()}% месяца',
              style: text.muted,
            ),
            const SizedBox(height: 16),
            ShadButton(
              height: 48,
              leading: const Icon(LucideIcons.scanFace, size: 18),
              onPressed: _open,
              child: const Text('Открыть по Face ID'),
            ),
          ],
        ),
      ),
    );
  }
}
