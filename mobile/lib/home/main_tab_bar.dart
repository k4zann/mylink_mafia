import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../theme.dart';

class MainTabBar extends StatelessWidget {
  const MainTabBar({super.key});

  static const _tabs = [
    (LucideIcons.house, 'Главная'),
    (LucideIcons.listTodo, 'Задачи'),
    (LucideIcons.layoutGrid, 'Сервисы'),
    (LucideIcons.circleUser, 'Профиль'),
  ];

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: const BoxDecoration(
      color: AppColors.surface,
      borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
    ),
    child: SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.all(8),
        child: Row(
          children: [
            for (final (i, (icon, label)) in _tabs.indexed)
              Expanded(child: _Tab(icon, label, isSelected: i == 0)),
          ],
        ),
      ),
    ),
  );
}

class _Tab extends StatelessWidget {
  const _Tab(this.icon, this.label, {required this.isSelected});

  final IconData icon;
  final String label;
  final bool isSelected;

  @override
  Widget build(BuildContext context) {
    final color = isSelected ? AppColors.primary : AppColors.textSecondary;
    return Semantics(
      selected: isSelected,
      child: Container(
        height: 64,
        decoration: BoxDecoration(
          color: isSelected ? AppColors.primaryLight : null,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 22, color: color),
            const SizedBox(height: 4),
            Text(
              label,
              style: ShadTheme.of(context).textTheme.small
                  .copyWith(fontSize: 13, color: color),
            ),
          ],
        ),
      ),
    );
  }
}
