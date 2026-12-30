import 'package:flutter/widgets.dart';

import '../salary/salary_store.dart';
import '../salary/unlock.dart';
import 'company_header.dart';
import 'day_card.dart';
import 'news_section.dart';
import 'salary_card.dart';

/// The «Главная» tab. Only the salary card reacts to taps.
class HomePage extends StatelessWidget {
  const HomePage({required this.store, required this.unlock, super.key});

  final SalaryStore store;
  final Unlock unlock;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      const CompanyHeader(),
      Expanded(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            const DayCard(),
            const SizedBox(height: 12),
            SalaryCard(store: store, unlock: unlock),
            const SizedBox(height: 16),
            const NewsSection(),
          ],
        ),
      ),
    ],
  );
}
