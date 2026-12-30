import 'package:flutter/widgets.dart';

import '../theme.dart';

/// Stands in for company logos and news photos.
class DemoPicture extends StatelessWidget {
  const DemoPicture({
    required this.width,
    required this.height,
    required this.radius,
    this.icon,
    super.key,
  });

  final double width, height, radius;
  final IconData? icon;

  @override
  Widget build(BuildContext context) => Container(
    width: width,
    height: height,
    decoration: BoxDecoration(
      gradient: const LinearGradient(
        begin: Alignment.topRight,
        end: Alignment.bottomLeft,
        colors: [AppColors.primary, AppColors.purple],
      ),
      borderRadius: BorderRadius.circular(radius),
    ),
    child: icon == null ? null : Icon(icon, size: 20, color: AppColors.surface),
  );
}
