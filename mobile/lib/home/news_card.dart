import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../widgets/app_card.dart';

class NewsCard extends StatelessWidget {
  const NewsCard({super.key});

  @override
  Widget build(BuildContext context) => AppCard(
    icon: LucideIcons.newspaper,
    title: 'Новости',
    trailing: const ShadBadge.secondary(child: Text('Новое')),
    child: Text(demoNews, style: ShadTheme.of(context).textTheme.muted),
  );
}
