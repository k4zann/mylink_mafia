import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mylink_salary/api/session.dart';

import 'fake_server.dart';

void main() {
  late FakeServer server;
  setUp(() {
    FlutterSecureStorage.setMockInitialValues({});
    server = FakeServer();
  });

  test('reads the server answer in Almaty time on any device', () async {
    final store = await server.signedInStore();
    await store.load();
    expect((store.now.day, store.now.hour, store.now.minute), (3, 14, 20));
    expect(store.month.days.first.start.hour, 9);
    // 8 h + 8 h + 4 h 20 min out of 32 h, give or take the seconds this test runs.
    expect(store.earned, closeTo(45000000 * 73200 ~/ 115200, 5000));
    expect(store.month.streak(store.now), 3);
  });

  test('a lost answer is retried with the same key and pays once', () async {
    final store = await server.signedInStore();
    await store.load();
    server.lostAnswers = 1;
    await store.withdraw(100000, toMyLinkCard: true);
    await pumpEventQueue();
    expect(server.withdrawals, hasLength(1));
    expect(store.withdrawn, 100000);
    expect(store.card!.balance, 100000);
    expect(store.canWithdraw, isTrue);
  });

  test('without any answer, withdrawing waits for a reload', () async {
    final store = await server.signedInStore();
    await store.load();
    server.isDown = true;
    await expectLater(
      store.withdraw(100000, toMyLinkCard: true),
      throwsException,
    );
    await pumpEventQueue();
    expect((store.isStale, store.canWithdraw), (true, false));

    server.isDown = false;
    await store.load();
    expect((store.isStale, store.canWithdraw), (false, true));
  });

  test('two separate withdrawals use different keys', () async {
    final store = await server.signedInStore();
    await store.load();
    await store.withdraw(100, toMyLinkCard: false);
    await store.withdraw(100, toMyLinkCard: false);
    await pumpEventQueue();
    expect(store.withdrawn, 200);
    expect(store.card!.balance, 0);
  });

  test('a refusal is not retried', () async {
    final store = await server.signedInStore();
    await store.load();
    server.refusesWithdrawals = true;
    await expectLater(
      store.withdraw(100, toMyLinkCard: true),
      throwsA(isA<ApiRefusal>().having((e) => e.status, 'status', 409)),
    );
    expect(
      server.requests.where((r) => r.url.path.endsWith('withdrawals')),
      hasLength(1),
    );
  });
}
