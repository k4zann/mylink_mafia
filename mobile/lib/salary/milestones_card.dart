import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../theme.dart';
import '../widgets/app_card.dart';

class MilestonesCard extends StatelessWidget {
  const MilestonesCard({required this.progress, super.key});

  final double progress;

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return AppCard(
      icon: LucideIcons.trophy,
      title: 'Цели месяца',
      child: Row(
        children: [
          for (final goal in const [25, 50, 75, 100])
            Expanded(
              child: Semantics(
                label: progress * 100 >= goal ? 'Достигнуто' : 'Впереди',
                child: Column(
                  children: [
                    CircleAvatar(
                      radius: 24,
                      backgroundColor: progress * 100 >= goal
                          ? AppColors.brand500
                          : AppColors.surfaceMuted,
                      child: Icon(
                        progress * 100 >= goal
                            ? LucideIcons.trophy
                            : LucideIcons.lock,
                        size: 20,
                        color: progress * 100 >= goal
                            ? AppColors.surface
                            : AppColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text('$goal%', style: text.small),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}
