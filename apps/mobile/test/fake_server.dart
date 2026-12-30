import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:mylink_salary/salary/salary_api.dart';
import 'package:mylink_salary/salary/salary_store.dart';

/// Answers like `apps/api`: two full shifts and a third one that is running, at 14:20.
class FakeServer {
  bool isDown = false;

  /// Handles the next withdrawal but loses the answer, this many times.
  int lostAnswers = 0;
  bool refusesWithdrawals = false;
  int logins = 0;
  bool inWallet = false;
  final withdrawals = <String, Map<String, dynamic>>{};
  final requests = <http.Request>[];

  late final store = SalaryStore(SalaryApi(MockClient(_handle)));

  Future<http.Response> _handle(http.Request request) async {
    requests.add(request);
    if (isDown) throw http.ClientException('offline');
    if (request.url.path == '/api/auth/login') {
      return _json(200, {'access_token': 'token-${++logins}'});
    }
    if (request.headers['Authorization'] != 'Bearer token-$logins') {
      return _json(401, {'detail': ''});
    }
    switch (request.url.path) {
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

  http.Response _json(int status, Object body) =>
      http.Response(jsonEncode(body), status);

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
