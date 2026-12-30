import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../widgets/app_card.dart';
import 'labeled_value.dart';
import 'salary.dart';
import 'salary_store.dart';

class HistoryCard extends StatelessWidget {
  const HistoryCard({required this.withdrawals, super.key});

  final List<Withdrawal> withdrawals;

  @override
  Widget build(BuildContext context) => AppCard(
    icon: LucideIcons.history,
    title: 'История выводов',
    child: Column(
      children: [
        for (final w in withdrawals)
          LabeledValue(
            '${w.at.day}.${w.at.month}  '
            '${w.toMyLinkCard ? 'Карта MyLink' : 'Карта банка $demoBankCard'}',
            money(w.amount),
          ),
      ],
    ),
  );
}
