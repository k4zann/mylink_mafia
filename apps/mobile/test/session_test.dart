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

  Future<Map<String, String>> stored() =>
      const FlutterSecureStorage().readAll();

  test('stays signed in after a restart', () async {
    await server.signedIn();
    final session = server.startApp();
    await session.restore();
    expect(session.status, SessionStatus.signedIn);
    expect(session.user!.position, 'Работник склада');
    expect(server.logins, 1);
  });

  test('signing out ends the session and forgets the token', () async {
    final session = await server.signedIn();
    expect(await stored(), hasLength(1));
    await session.signOut();
    expect((session.status, session.user), (SessionStatus.signedOut, null));
    expect(await stored(), isEmpty);

    final restarted = server.startApp();
    await restarted.restore();
    expect(restarted.status, SessionStatus.signedOut);
  });

  test('without an answer, signing out changes nothing', () async {
    final session = await server.signedIn();
    server.isDown = true;
    await expectLater(session.signOut(), throwsException);
    expect(session.status, SessionStatus.signedIn);
    expect(await stored(), hasLength(1));
  });

  test('a session the server has ended counts as signed out', () async {
    final session = await server.signedIn();
    server.logins++;
    await expectLater(
      session.get('salary/current'),
      throwsA(isA<ApiRefusal>()),
    );
    expect(session.status, SessionStatus.signedOut);
    expect(await stored(), isEmpty);
    await session.signOut(); // nothing left to end, and no error
  });

  test('a late refusal does not end the next session', () async {
    final session = await server.signedIn();
    final late = session.get('salary/current');
    final refused = expectLater(late, throwsA(isA<ApiRefusal>()));
    server.logins++;
    await session.signIn('employee@example.com', 'employee-pass');
    await refused;
    expect(session.status, SessionStatus.signedIn);
  });

  test('keeps the token while the server is down', () async {
    await server.signedIn();
    server.isDown = true;
    final session = server.startApp();
    await session.restore();
    expect(session.status, SessionStatus.unavailable);

    server.isDown = false;
    await session.restore();
    expect(session.status, SessionStatus.signedIn);
  });

  test('a browser relies on the cookie and never keeps the token', () async {
    server.hasCookie = true;
    final session = server.startInBrowser();
    await session.signIn('employee@example.com', 'employee-pass');
    await session.get('salary/current');
    expect(server.requests.last.headers, isNot(contains('Authorization')));
    expect(await stored(), isEmpty);

    final reopened = server.startInBrowser();
    await reopened.restore();
    expect(reopened.status, SessionStatus.signedIn);
  });
}
