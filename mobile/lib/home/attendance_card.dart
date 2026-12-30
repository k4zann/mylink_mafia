import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../widgets/app_card.dart';

class AttendanceCard extends StatelessWidget {
  const AttendanceCard({super.key});

  @override
  Widget build(BuildContext context) => const AppCard(
    icon: LucideIcons.clock,
    title: 'Рабочий день',
    child: Row(
      children: [
        Expanded(child: _Fact('Приход', demoCheckIn)),
        Expanded(child: _Fact('Уход', '—')),
        Expanded(child: _Fact('График', demoSchedule)),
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
