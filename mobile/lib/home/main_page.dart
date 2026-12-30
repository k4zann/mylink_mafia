import 'package:flutter/material.dart';

import '../salary/salary_store.dart';
import '../salary/unlock.dart';
import '../theme.dart';
import 'home_page.dart';
import 'main_tab_bar.dart';

/// The app shell: the current tab above the tab bar.
class MainPage extends StatelessWidget {
  const MainPage({required this.store, required this.unlock, super.key});

  final SalaryStore store;
  final Unlock unlock;

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: AppColors.surfaceMuted,
    bottomNavigationBar: const MainTabBar(),
    body: SafeArea(
      child: HomePage(store: store, unlock: unlock),
    ),
  );
}
