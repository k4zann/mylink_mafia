import 'package:flutter/widgets.dart';

import '../theme.dart';

/// The white bar with rounded bottom corners that tops every screen.
class TopBar extends StatelessWidget {
  const TopBar({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: const BoxDecoration(
      color: AppColors.surface,
      borderRadius: BorderRadius.vertical(bottom: Radius.circular(20)),
    ),
    child: SafeArea(bottom: false, child: SizedBox(height: 56, child: child)),
  );
}
