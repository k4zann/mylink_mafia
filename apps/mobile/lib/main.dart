import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:http/http.dart' as http;
import 'package:shadcn_ui/shadcn_ui.dart';

import 'home/main_page.dart';
import 'salary/salary_api.dart';
import 'salary/salary_store.dart';
import 'salary/unlock.dart';
import 'theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final store = SalaryStore(SalaryApi(http.Client()))..load();
  AppLifecycleListener(onResume: store.load);
  Timer.periodic(const Duration(seconds: 1), (_) => store.tick());
  runApp(SalaryApp(store: store));
}

class SalaryApp extends StatelessWidget {
  const SalaryApp({
    required this.store,
    this.unlock = unlockWithBiometrics,
    super.key,
  });

  final SalaryStore store;
  final Unlock unlock;

  @override
  Widget build(BuildContext context) => ShadApp(
    title: 'MyLink',
    debugShowCheckedModeBanner: false,
    theme: appTheme,
    locale: const Locale('ru'),
    supportedLocales: const [Locale('ru')],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: MainPage(store: store, unlock: unlock),
  );
}
