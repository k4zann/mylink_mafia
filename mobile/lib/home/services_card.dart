import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../theme.dart';
import '../widgets/app_card.dart';

class ServicesCard extends StatelessWidget {
  const ServicesCard({super.key});

  @override
  Widget build(BuildContext context) => AppCard(
    icon: LucideIcons.layoutGrid,
    title: 'Сервисы',
    child: Row(
      children: [
        for (final (icon, label) in demoServices)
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
