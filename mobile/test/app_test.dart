import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mylink_salary/data/demo_data.dart';
import 'package:mylink_salary/main.dart';
import 'package:mylink_salary/salary/salary_page.dart';
import 'package:mylink_salary/salary/salary_store.dart';

void main() {
  late SalaryStore store;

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

  Future<void> open(WidgetTester tester, {required bool isUnlocked}) async {
    tester.view.physicalSize = const Size(375, 667);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final now = DateTime(2026, 12, 22, 14, 20);
    store = SalaryStore(month: demoSalaryStore().month, clock: () => now);
    await tester.pumpWidget(
      SalaryApp(store: store, unlock: (_) async => isUnlocked),
    );
    await tester.tap(find.text('Открыть по Face ID'));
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
    await tester.ensureVisible(find.text('Вывести'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Вывести'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Всё'));
    await tester.pump();
    await tester.tap(find.text('Подтвердить'));
    await tester.pumpAndSettle();

    expect(store.cardBalance, available ~/ 100 * 100);
    expect(store.available, lessThan(100));
    expect(() => store.withdraw(100, toMyLinkCard: true), throwsArgumentError);
    await tester.pumpAndSettle(const Duration(seconds: 6));
  });
}
