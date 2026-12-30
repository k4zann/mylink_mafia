import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../widgets/app_card.dart';

class TasksCard extends StatelessWidget {
  const TasksCard({super.key});

  @override
  Widget build(BuildContext context) => AppCard(
    icon: LucideIcons.listChecks,
    title: 'Мои задачи',
    trailing: const ShadBadge.destructive(child: Text(demoTaskCount)),
    child: Text(demoTasks, style: ShadTheme.of(context).textTheme.muted),
  );
}
