import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../theme.dart';
import 'demo_picture.dart';

class NewsSection extends StatelessWidget {
  const NewsSection({super.key});

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return Column(
      children: [
        Row(
          children: [
            Expanded(child: Text('Новости', style: text.large)),
            Text('Все', style: text.small.copyWith(color: AppColors.primary)),
            const Icon(
              LucideIcons.chevronRight,
              size: 20,
              color: AppColors.primary,
            ),
          ],
        ),
        for (final (icon, title, category, date) in demoNews)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: _NewsCard(
              icon: icon,
              title: title,
              details: '$demoCompany  ·  $category  ·  $date',
            ),
          ),
      ],
    );
  }
}

class _NewsCard extends StatelessWidget {
  const _NewsCard({
    required this.icon,
    required this.title,
    required this.details,
  });

  final IconData icon;
  final String title, details;

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                DemoPicture(width: 74, height: 42, radius: 12, icon: icon),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    title,
                    style: text.large,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(
            height: 1,
            width: double.infinity,
            child: ColoredBox(color: AppColors.border),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
            child: Row(
              children: [
                const DemoPicture(width: 20, height: 20, radius: 10),
                const SizedBox(width: 4),
                Expanded(
                  child: Text(
                    details,
                    style: text.muted,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
