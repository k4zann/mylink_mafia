import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../theme.dart';

class MainTabBar extends StatelessWidget {
  const MainTabBar({
    required this.selected,
    required this.onSelected,
    super.key,
  });

  static const home = 0, profile = 3;

  final int selected;
  final ValueChanged<int> onSelected;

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
              Expanded(
                child: _Tab(
                  icon,
                  label,
                  isSelected: i == selected,
                  // The other two tabs are drawn but have no screens yet.
                  onTap: i == home || i == profile ? () => onSelected(i) : null,
                ),
              ),
          ],
        ),
      ),
    ),
  );
}

class _Tab extends StatelessWidget {
  const _Tab(
    this.icon,
    this.label, {
    required this.isSelected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool isSelected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final color = isSelected ? AppColors.primary : AppColors.textSecondary;
    return Semantics(
      selected: isSelected,
      button: onTap != null,
      child: GestureDetector(
        onTap: onTap,
        behavior: HitTestBehavior.opaque,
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
      ),
    );
  }
}
