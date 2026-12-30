import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mylink_salary/main.dart';
import 'package:mylink_salary/salary_store.dart';

void main() {
  testWidgets('withdraws everything to the MyLink card', (tester) async {
    // The default test font is far wider than Manrope and overflows buttons.
    await (FontLoader('Manrope')
          ..addFont(rootBundle.load('assets/fonts/Manrope_400Regular.ttf'))
          ..addFont(rootBundle.load('assets/fonts/Manrope_600SemiBold.ttf')))
        .load();
    tester.view.physicalSize = const Size(375, 667);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final now = DateTime(2026, 12, 22, 14, 20);
    final demo = SalaryStore.demo();
    final store = SalaryStore(month: demo.month, clock: () => now);
    final available = store.available;

    await tester.pumpWidget(SalaryApp(store: store));
    await tester.tap(find.text('Заработано в декабре'));
    await tester.pumpAndSettle();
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
