import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mylink_salary/main.dart';
import 'package:mylink_salary/salary/salary_page.dart';
import 'package:mylink_salary/salary/salary_store.dart';

import 'fake_server.dart';

void main() {
  late FakeServer server;
  late SalaryStore store;

  setUp(() {
    server = FakeServer();
    store = server.store;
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

  Future<void> start(WidgetTester tester, {bool isUnlocked = true}) async {
    tester.view.physicalSize = const Size(375, 667);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await store.load();
    await tester.pumpWidget(
      SalaryApp(store: store, unlock: (_) async => isUnlocked),
    );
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

  testWidgets('offers a retry when the server is down', (tester) async {
    server.isDown = true;
    await start(tester);
    expect(find.text('Не удалось загрузить'), findsOneWidget);

    server.isDown = false;
    await tester.tap(find.text('Повторить'));
    await tester.pumpAndSettle();
    expect(find.text('Открыть по Face ID'), findsOneWidget);
  });
}
