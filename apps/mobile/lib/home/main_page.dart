import 'package:flutter/material.dart';

import '../api/session.dart';
import '../profile/profile_page.dart';
import '../salary/salary_store.dart';
import '../salary/unlock.dart';
import '../theme.dart';
import 'home_page.dart';
import 'main_tab_bar.dart';

/// The app shell: the current tab above the tab bar.
class MainPage extends StatefulWidget {
  const MainPage({
    required this.session,
    required this.store,
    required this.unlock,
    super.key,
  });

  final Session session;
  final SalaryStore store;
  final Unlock unlock;

  @override
  State<MainPage> createState() => _MainPageState();
}

class _MainPageState extends State<MainPage> {
  int _tab = MainTabBar.home;

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: AppColors.background,
    bottomNavigationBar: MainTabBar(
      selected: _tab,
      onSelected: (tab) => setState(() => _tab = tab),
    ),
    body: _tab == MainTabBar.profile
        ? ProfilePage(session: widget.session)
        : HomePage(store: widget.store, unlock: widget.unlock),
  );
}
