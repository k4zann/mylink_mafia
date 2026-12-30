import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../theme.dart';

class HomeHeader extends StatelessWidget {
  const HomeHeader({super.key});

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return Row(
      children: [
        Container(
          width: 44,
          height: 44,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColors.brand500,
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(
            demoInitials,
            style: text.small.copyWith(color: AppColors.surface),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(demoName, style: text.large),
              Text(demoDate, style: text.muted),
            ],
          ),
        ),
        const Icon(LucideIcons.bell, color: AppColors.textSecondary),
      ],
    );
  }
}
