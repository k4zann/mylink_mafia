import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../theme.dart';

class MainTabBar extends StatelessWidget {
  const MainTabBar({super.key});

  static const _tabs = [
    (LucideIcons.house, 'Главная'),
    (LucideIcons.layoutGrid, 'Сервисы'),
    (LucideIcons.listChecks, 'Задачи'),
    (LucideIcons.user, 'Профиль'),
  ];

  @override
  Widget build(BuildContext context) => Container(
    decoration: const BoxDecoration(
      color: AppColors.surface,
      border: Border(top: BorderSide(color: AppColors.border)),
    ),
    child: SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          children: [
            for (final (i, (icon, label)) in _tabs.indexed)
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      icon,
                      size: 22,
                      color: i == 0
                          ? AppColors.brand500
                          : AppColors.textSecondary,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      label,
                      style: ShadTheme.of(context).textTheme.muted.copyWith(
                        fontSize: 11,
                        color: i == 0 ? AppColors.brand500 : null,
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    ),
  );
}
