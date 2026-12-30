import 'dart:math';

import '../api/session.dart';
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

/// The salary slice of `apps/api`.
class SalaryApi {
  SalaryApi(this._session);

  final Session _session;

  Future<SalarySnapshot> current() async =>
      _snapshot(await _session.get('salary/current') as Map<String, dynamic>);

  /// Retries once with the same key, so a lost answer cannot pay twice.
  Future<void> withdraw(int amount, {required bool toMyLinkCard}) async {
    final random = Random.secure();
    final key = [
      for (var i = 0; i < 16; i++)
        random.nextInt(256).toRadixString(16).padLeft(2, '0'),
    ].join();
    Future<void> send() => _session.post(
      'salary/withdrawals',
      headers: {'Idempotency-Key': key},
      body: {
        'amount': amount,
        'destination': toMyLinkCard ? 'mylink_card' : 'bank_card',
      },
    );
    try {
      await send();
    } on ApiRefusal {
      rethrow;
    } on Exception {
      await send();
    }
  }

  Future<void> addCardToWallet() => _session.post('salary/card/wallet');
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
