import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mylink_salary/api/session.dart';
import 'package:mylink_salary/home/main_page.dart';
import 'package:mylink_salary/main.dart';
import 'package:mylink_salary/salary/salary_page.dart';
import 'package:mylink_salary/salary/salary_store.dart';

import 'fake_server.dart';

void main() {
  late FakeServer server;
  late SalaryStore store;

  setUp(() {
    FlutterSecureStorage.setMockInitialValues({});
    server = FakeServer();
  });

  // The default test font is far wider than Roboto and overflows buttons.
  setUpAll(() {
    final fonts =
        '${Platform.environment['FLUTTER_ROOT']}/bin/cache/artifacts/material_fonts';
    final loader = FontLoader('Roboto');
    for (final weight in const ['Regular', 'Medium', 'Bold']) {
      final bytes = File('$fonts/Roboto-$weight.ttf').readAsBytesSync();
      loader.addFont(Future.value(bytes.buffer.asByteData()));
    }
    return loader.load();
  });

  Future<void> pumpApp(
    WidgetTester tester,
    Session session, {
    bool isUnlocked = true,
  }) async {
    tester.view.physicalSize = const Size(375, 667);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MyLinkApp(session: session, unlock: (_) async => isUnlocked),
    );
    await tester.pumpAndSettle();
  }

  Future<void> start(WidgetTester tester, {bool isUnlocked = true}) async {
    await pumpApp(tester, await server.signedIn(), isUnlocked: isUnlocked);
    store = tester.widget<MainPage>(find.byType(MainPage)).store;
  }

  /// The app without a remembered session.
  Future<void> startSignedOut(WidgetTester tester) async {
    final session = server.startApp();
    await session.restore();
    await pumpApp(tester, session);
  }

  Finder field(String label) =>
      find.byWidgetPredicate((widget) => widget.key == ValueKey(label));

  Future<void> tapText(WidgetTester tester, String text) async {
    await tester.ensureVisible(find.text(text).last);
    await tester.pumpAndSettle();
    await tester.tap(find.text(text).last);
    await tester.pumpAndSettle();
  }

  Future<void> open(WidgetTester tester, {required bool isUnlocked}) async {
    await start(tester, isUnlocked: isUnlocked);
    await tester.tap(find.text('Открыть по Face ID'));
    await tester.pumpAndSettle();
  }

  Future<void> withdrawAll(WidgetTester tester) async {
    await tester.ensureVisible(find.text('Вывести'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Вывести'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Всё'));
    await tester.pump();
    await tester.tap(find.text('Подтвердить'));
    await tester.pumpAndSettle();
  }

  testWidgets('stays closed and shows no amount without an unlock', (
    tester,
  ) async {
    await open(tester, isUnlocked: false);
    expect(find.byType(SalaryPage), findsNothing);
    expect(
      find.textContaining('₸').evaluate().map((e) => (e.widget as Text).data),
      ['000 000,00 ₸'],
    );
  });

  testWidgets('locks again when the app goes to the background', (
    tester,
  ) async {
    await open(tester, isUnlocked: true);
    expect(find.byType(SalaryPage), findsOneWidget);
    for (final state in const [
      AppLifecycleState.inactive,
      AppLifecycleState.hidden,
      AppLifecycleState.paused,
      AppLifecycleState.hidden,
      AppLifecycleState.inactive,
      AppLifecycleState.resumed,
    ]) {
      tester.binding.handleAppLifecycleStateChanged(state);
    }
    await tester.pumpAndSettle();
    expect(find.byType(SalaryPage), findsNothing);
  });

  testWidgets('withdraws everything to the MyLink card', (tester) async {
    await open(tester, isUnlocked: true);
    final available = store.available;
    await withdrawAll(tester);

    final withdrawn = store.withdrawn;
    // The amount keeps growing while the test runs, so allow a few seconds of it.
    expect(
      withdrawn,
      inInclusiveRange(available ~/ 100 * 100, available + 2000),
    );
    expect(store.card!.balance, withdrawn);
    expect(find.textContaining('₸ выведено'), findsOneWidget);
    await tester.pumpAndSettle(const Duration(seconds: 6));
  });

  testWidgets('says so when the server refuses a withdrawal', (tester) async {
    await open(tester, isUnlocked: true);
    server.refusesWithdrawals = true;
    await withdrawAll(tester);
    expect(find.text('Сумма больше доступной'), findsOneWidget);
    expect(store.withdrawn, 0);
    await tester.pumpAndSettle(const Duration(seconds: 6));
  });

  testWidgets('adds the card to the wallet', (tester) async {
    await open(tester, isUnlocked: true);
    await tester.ensureVisible(find.text('Добавить в Google Pay'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Добавить в Google Pay'));
    await tester.pumpAndSettle();
    expect(server.inWallet, isTrue);
    expect(find.text('Добавлена в Google Pay'), findsOneWidget);
    await tester.pumpAndSettle(const Duration(seconds: 6));
  });

  testWidgets('offers a retry when the salary does not load', (tester) async {
    final session = await server.signedIn();
    server.isDown = true;
    await pumpApp(tester, session);
    expect(find.text('Не удалось загрузить'), findsOneWidget);

    server.isDown = false;
    await tapText(tester, 'Повторить');
    expect(find.text('Открыть по Face ID'), findsOneWidget);
  });

  testWidgets('signs in with the right password only', (tester) async {
    await startSignedOut(tester);
    expect(find.text('Войти в аккаунт'), findsOneWidget);

    await tapText(tester, 'Войти');
    expect(find.text('Заполните это поле'), findsNWidgets(2));
    expect(server.requests, isEmpty);

    await tester.enterText(field('Email'), ' employee@example.com ');
    await tester.enterText(field('Пароль'), 'wrong');
    await tapText(tester, 'Войти');
    expect(find.text('Неверная почта или пароль'), findsOneWidget);

    await tester.enterText(field('Пароль'), 'employee-pass');
    await tapText(tester, 'Войти');
    expect(find.byType(MainPage), findsOneWidget);
    expect(find.text('Открыть по Face ID'), findsOneWidget);
  });

  testWidgets('says when the server does not answer a sign-in', (tester) async {
    await startSignedOut(tester);
    server.isDown = true;
    await tester.enterText(field('Email'), 'employee@example.com');
    await tester.enterText(field('Пароль'), 'employee-pass');
    await tapText(tester, 'Войти');
    expect(find.textContaining('Сервис временно недоступен'), findsOneWidget);
  });

  testWidgets('tells how to get a new password', (tester) async {
    await startSignedOut(tester);
    await tapText(tester, 'Забыли пароль?');
    expect(find.textContaining('администратор'), findsOneWidget);
  });

  testWidgets('registers a new account', (tester) async {
    await startSignedOut(tester);
    await tapText(tester, 'Зарегистрируйтесь');

    await tester.enterText(field('Имя'), 'Новый Человек');
    await tester.enterText(field('Email'), 'employee@example.com');
    await tester.enterText(field('Пароль'), 'short');
    await tapText(tester, 'Создать аккаунт');
    expect(find.text('Не менее 8 символов'), findsOneWidget);
    expect(find.text('Выберите должность'), findsWidgets);

    await tester.enterText(field('Пароль'), 'long-enough');
    await tester.tap(find.byType(DropdownButtonFormField<int>));
    await tester.pumpAndSettle();
    await tapText(tester, 'Работник склада');
    await tapText(tester, 'Создать аккаунт');
    expect(find.text('Пользователь с такой почтой уже есть'), findsOneWidget);

    await tester.enterText(field('Email'), 'new@example.com');
    await tapText(tester, 'Создать аккаунт');
    expect(find.byType(MainPage), findsOneWidget);
    expect(server.accounts, containsPair('new@example.com', 'long-enough'));
  });

  testWidgets('shows the profile and signs out', (tester) async {
    await start(tester);
    await tapText(tester, 'Профиль');
    expect(find.text('Тестовый Сотрудник'), findsOneWidget);
    expect(find.text('Работник склада'), findsOneWidget);

    server.isDown = true;
    await tapText(tester, 'Выйти');
    expect(find.text('Не удалось выйти'), findsOneWidget);
    expect(find.byType(MainPage), findsOneWidget);
    await tester.pumpAndSettle(const Duration(seconds: 6));

    server.isDown = false;
    await tapText(tester, 'Выйти');
    expect(find.text('Войти в аккаунт'), findsOneWidget);
  });

  testWidgets('closes the salary screen when the session ends', (tester) async {
    await open(tester, isUnlocked: true);
    server.logins++;
    await store.load();
    await tester.pumpAndSettle();
    expect(find.byType(SalaryPage), findsNothing);
    expect(find.text('Войти в аккаунт'), findsOneWidget);
  });

  testWidgets('offers a retry when the server is down at the start', (
    tester,
  ) async {
    await server.signedIn();
    server.isDown = true;
    final session = server.startApp();
    await session.restore();
    await pumpApp(tester, session);
    expect(find.text('Нет связи с сервером'), findsOneWidget);

    server.isDown = false;
    await tapText(tester, 'Повторить');
    expect(find.byType(MainPage), findsOneWidget);
  });
}
