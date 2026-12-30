import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../data/demo_data.dart';
import 'salary.dart';

class Withdrawal {
  const Withdrawal({
    required this.amount,
    required this.toMyLinkCard,
    required this.at,
  });

  final int amount;
  final bool toMyLinkCard;
  final DateTime at;
}

typedef SalaryCardInfo = ({String last4, int balance, bool inWallet});

/// One answer of `GET /salary/current`. Times are Almaty wall-clock time.
typedef SalarySnapshot = ({
  DateTime serverTime,
  SalaryMonth month,
  List<Withdrawal> withdrawals,
  SalaryCardInfo? card,
});

/// The server understood the request and refused it, so nothing changed.
class ApiRefusal implements Exception {
  const ApiRefusal(this.code);

  final String? code;

  @override
  String toString() => 'ApiRefusal($code)';
}

/// The salary service in `backend/`. Anything thrown except [ApiRefusal] means
/// the outcome is unknown.
class SalaryApi {
  SalaryApi(this._client);

  final http.Client _client;

  static const _timeout = Duration(seconds: 10);
  static const _apiUrl = String.fromEnvironment('API_URL');

  /// In a browser the API is on the page's own origin; see `web_dev_config.yaml`.
  static final _base = switch (_apiUrl) {
    '' when kIsWeb => Uri.base,
    '' when defaultTargetPlatform == TargetPlatform.android => Uri.parse(
      'http://10.0.2.2:8001',
    ),
    '' => Uri.parse('http://localhost:8001'),
    _ => Uri.parse(_apiUrl),
  };

  // In production the gateway sets this header after sign-in, not the app.
  static const _headers = {'MY-EMPLOYEE': demoEmployeeId};

  Future<SalarySnapshot> current() async => _snapshot(
    _read(
      await _client.get(_url('current'), headers: _headers).timeout(_timeout),
    ),
  );

  /// Retries once with the same key, so a lost answer cannot pay twice.
  Future<void> withdraw(int amount, {required bool toMyLinkCard}) async {
    final random = Random.secure();
    final key = [
      for (var i = 0; i < 16; i++)
        random.nextInt(256).toRadixString(16).padLeft(2, '0'),
    ].join();
    Future<void> send() => _post(
      'withdrawals',
      headers: {'Idempotency-Key': key, 'Content-Type': 'application/json'},
      body: jsonEncode({
        'amount': amount,
        'destination': toMyLinkCard ? 'mylink_card' : 'bank_card',
      }),
    );
    try {
      await send();
    } on ApiRefusal {
      rethrow;
    } on Exception {
      await send();
    }
  }

  Future<void> addCardToWallet() => _post('card/wallet');

  Future<void> _post(
    String path, {
    Map<String, String> headers = const {},
    String? body,
  }) async => _read(
    await _client
        .post(_url(path), headers: {..._headers, ...headers}, body: body)
        .timeout(_timeout),
  );

  Uri _url(String path) => _base.resolve('/api/v1/salary/$path');
}

Map<String, dynamic> _read(http.Response response) {
  final status = response.statusCode;
  if (status >= 500) throw http.ClientException('Server error $status');
  final body = jsonDecode(response.body) as Map<String, dynamic>;
  if (status >= 400) throw ApiRefusal(body['code'] as String?);
  return body;
}

SalarySnapshot _snapshot(Map<String, dynamic> json) => (
  serverTime: _time(json['server_time'])!,
  month: SalaryMonth(
    salary: json['salary'] as int,
    advancePercent: json['advance_percent'] as int,
    days: [
      for (final day in json['days'] as List)
        WorkDay(
          start: _time(day['start'])!,
          end: _time(day['end'])!,
          breakStart: _time(day['break_start'])!,
          breakEnd: _time(day['break_end'])!,
          checkIn: _time(day['check_in']),
          checkOut: _time(day['check_out']),
        ),
    ],
  ),
  withdrawals: [
    for (final w in json['withdrawals'] as List)
      Withdrawal(
        amount: w['amount'] as int,
        toMyLinkCard: w['destination'] == 'mylink_card',
        at: _time(w['created_at'])!,
      ),
  ],
  card: switch (json['card']) {
    final Map<String, dynamic> card => (
      last4: card['last4'] as String,
      balance: card['balance'] as int,
      inWallet: card['in_wallet'] as bool,
    ),
    _ => null,
  },
);

/// Shifted by +5 h, so `.day` and `.hour` read as Almaty time on any phone.
DateTime? _time(dynamic value) => value == null
    ? null
    : DateTime.parse(value as String).toUtc().add(const Duration(hours: 5));
