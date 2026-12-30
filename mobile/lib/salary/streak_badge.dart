import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../theme.dart';
import 'salary_store.dart';

class StreakBadge extends StatelessWidget {
  const StreakBadge({required this.store, super.key});

  final SalaryStore store;

  @override
  Widget build(BuildContext context) => Semantics(
    label: 'Смен подряд без опозданий',
    child: ShadBadge(
      backgroundColor: AppColors.orangeLight,
      foregroundColor: AppColors.orange,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(LucideIcons.flame, size: 14, color: AppColors.orange),
          const SizedBox(width: 4),
          Text('${store.month.streak(store.now)}'),
        ],
      ),
    ),
  );
}

// Everything below is hardcoded and does not react to taps.
