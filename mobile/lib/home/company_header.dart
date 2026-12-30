import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../widgets/top_bar.dart';
import 'demo_picture.dart';

class CompanyHeader extends StatelessWidget {
  const CompanyHeader({super.key});

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return TopBar(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Row(
          children: [
            const DemoPicture(width: 38, height: 38, radius: 12),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Компания', style: text.muted.copyWith(fontSize: 11)),
                  Text(demoCompany, style: text.large.copyWith(height: 1.2)),
                ],
              ),
            ),
            const Icon(LucideIcons.chevronDown, size: 20),
          ],
        ),
      ),
    );
  }
}
