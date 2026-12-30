import 'package:flutter/widgets.dart';

import '../salary/salary_store.dart';
import '../salary/unlock.dart';
import 'attendance_card.dart';
import 'home_header.dart';
import 'news_card.dart';
import 'salary_card.dart';
import 'services_card.dart';
import 'tasks_card.dart';

/// The «Главная» tab. Only the salary card reacts to taps.
class HomePage extends StatelessWidget {
  const HomePage({required this.store, required this.unlock, super.key});

  final SalaryStore store;
  final Unlock unlock;

  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.all(16),
    children: [
      const HomeHeader(),
      const SizedBox(height: 16),
      SalaryCard(store: store, unlock: unlock),
      const SizedBox(height: 12),
      const AttendanceCard(),
      const SizedBox(height: 12),
      const ServicesCard(),
      const SizedBox(height: 12),
      const TasksCard(),
      const SizedBox(height: 12),
      const NewsCard(),
    ],
  );
}
