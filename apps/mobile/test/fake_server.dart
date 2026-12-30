import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:mylink_salary/api/session.dart';
import 'package:mylink_salary/salary/salary_api.dart';
import 'package:mylink_salary/salary/salary_store.dart';

/// Answers like `apps/api`: two full shifts and a third one that is running, at 14:20.
class FakeServer {
  bool isDown = false;

  /// Handles the next withdrawal but loses the answer, this many times.
  int lostAnswers = 0;
  bool refusesWithdrawals = false;

  /// Email to password. The one below exists from the start.
  final accounts = {'employee@example.com': 'employee-pass'};

  /// Only the token of the last sign-in works. Raising this ends the session.
  int logins = 0;

  /// Like a browser: the server knows the session by its cookie, without a token.
  bool hasCookie = false;
  bool inWallet = false;
  final withdrawals = <String, Map<String, dynamic>>{};
  final requests = <http.Request>[];

  /// A new start of the app on a phone that keeps its secure storage.
  Session startApp() =>
      Session(MockClient(_handle), tokens: const FlutterSecureStorage());

  Session startInBrowser() => Session(MockClient(_handle), tokens: null);

  Future<Session> signedIn() async {
    final session = startApp();
    await session.signIn('employee@example.com', 'employee-pass');
    return session;
  }

  Future<SalaryStore> signedInStore() async =>
      SalaryStore(SalaryApi(await signedIn()), cardholder: 'Тест');

  Future<http.Response> _handle(http.Request request) async {
    requests.add(request);
    if (isDown) throw http.ClientException('offline');
    switch (request.url.path) {
      case '/api/positions':
        return _json(200, [_position]);
      case '/api/auth/login':
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        return accounts[body['email']] == body['password']
            ? _startSession(200)
            : _json(401, {'detail': 'Неверная почта или пароль'});
      case '/api/auth/register':
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        if (accounts.containsKey(body['email'])) {
          return _json(409, {'detail': 'Пользователь с такой почтой уже есть'});
        }
        accounts[body['email'] as String] = body['password'] as String;
        return _startSession(201);
    }
    final token = request.headers['Authorization'];
    if (token == null ? !hasCookie : token != 'Bearer token-$logins') {
      return _json(401, {'detail': 'Войдите в систему'});
    }
    switch (request.url.path) {
      case '/api/auth/me':
        return _json(200, _user);
      case '/api/auth/logout':
        logins++;
        hasCookie = false;
        return http.Response('', 204);
      case '/api/salary/current':
        return _json(200, _current);
      case '/api/salary/card/wallet':
        inWallet = true;
        return _json(200, {});
      case '/api/salary/withdrawals':
        if (refusesWithdrawals) return _json(409, {'detail': ''});
        final body = withdrawals.putIfAbsent(
          request.headers['Idempotency-Key']!,
          () => {
            ...jsonDecode(request.body) as Map<String, dynamic>,
            'created_at': '2026-12-03T14:20:00+05:00',
          },
        );
        if (lostAnswers > 0) {
          lostAnswers--;
          throw http.ClientException('connection closed');
        }
        return _json(201, body);
    }
    return _json(404, {'detail': ''});
  }

  http.Response _startSession(int status) =>
      _json(status, {'access_token': 'token-${++logins}', 'user': _user});

  static const _position = {'id': 3, 'name': 'Работник склада'};
  static const _user = {
    'name': 'Тестовый Сотрудник',
    'email': 'employee@example.com',
    'position': _position,
  };

  http.Response _json(int status, Object body) => http.Response.bytes(
    utf8.encode(jsonEncode(body)),
    status,
    headers: {'content-type': 'application/json'},
  );

  Map<String, dynamic> get _current => {
    'server_time': '2026-12-03T14:20:00+05:00',
    'salary': 45000000,
    'advance_percent': 50,
    'days': [
      for (final day in ['01', '02', '03', '04'])
        {
          'start': '2026-12-${day}T09:00:00+05:00',
          'end': '2026-12-${day}T18:00:00+05:00',
          'break_start': '2026-12-${day}T13:00:00+05:00',
          'break_end': '2026-12-${day}T14:00:00+05:00',
          'check_in': day == '04' ? null : '2026-12-${day}T08:57:00+05:00',
          'check_out': day.compareTo('03') < 0
              ? '2026-12-${day}T18:04:00+05:00'
              : null,
        },
    ],
    'withdrawals': withdrawals.values.toList().reversed.toList(),
    'card': {
      'last4': '2027',
      'balance': withdrawals.values
          .where((w) => w['destination'] == 'mylink_card')
          .fold<int>(0, (sum, w) => sum + (w['amount'] as int)),
      'in_wallet': inWallet,
    },
  };
}
