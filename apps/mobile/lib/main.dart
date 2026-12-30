import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:shadcn_ui/shadcn_ui.dart';

import 'api/session.dart';
import 'auth/sign_in_page.dart';
import 'auth/start_page.dart';
import 'home/main_page.dart';
import 'salary/salary_api.dart';
import 'salary/salary_store.dart';
import 'salary/unlock.dart';
import 'theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final session = Session(
    http.Client(),
    tokens: kIsWeb ? null : const FlutterSecureStorage(),
  )..restore();
  runApp(MyLinkApp(session: session));
}

class MyLinkApp extends StatelessWidget {
  const MyLinkApp({
    required this.session,
    this.unlock = unlockWithBiometrics,
    super.key,
  });

  final Session session;
  final Unlock unlock;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: session,
    builder: (context, _) => ShadApp(
      // Signing in or out starts over, so no screen of the previous user stays open.
      key: ObjectKey(session.user),
      title: 'MyLink',
      debugShowCheckedModeBanner: false,
      theme: appTheme,
      locale: const Locale('ru'),
      supportedLocales: const [Locale('ru')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      home: switch (session.status) {
        SessionStatus.restoring => const StartPage(),
        SessionStatus.unavailable => StartPage(onRetry: session.restore),
        SessionStatus.signedOut => SignInPage(session: session),
        SessionStatus.signedIn => _SignedIn(session: session, unlock: unlock),
      },
    ),
  );
}

/// Owns the data of one signed-in user.
class _SignedIn extends StatefulWidget {
  const _SignedIn({required this.session, required this.unlock});

  final Session session;
  final Unlock unlock;

  @override
  State<_SignedIn> createState() => _SignedInState();
}

class _SignedInState extends State<_SignedIn> {
  late final _store = SalaryStore(
    SalaryApi(widget.session),
    cardholder: widget.session.user!.name,
  );
  late final AppLifecycleListener _lifecycle;
  late final Timer _clock;

  @override
  void initState() {
    super.initState();
    _store.load();
    _lifecycle = AppLifecycleListener(onResume: _store.load);
    _clock = Timer.periodic(const Duration(seconds: 1), (_) => _store.tick());
  }

  @override
  void dispose() {
    _clock.cancel();
    _lifecycle.dispose();
    _store.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) =>
      MainPage(session: widget.session, store: _store, unlock: widget.unlock);
}
