import 'package:flutter/foundation.dart';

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

/// Screen state. The backend service replaces the demo data and the mutations.
class SalaryStore extends ChangeNotifier {
  SalaryStore({
    required this.month,
    required this.clock,
    List<Withdrawal> withdrawals = const [],
  }) : withdrawals = [...withdrawals];

  /// Starts mid-shift on a fixed date, so the counter always runs during a demo.
  factory SalaryStore.demo() {
    final sinceLaunch = Stopwatch()..start();
    return SalaryStore(
      month: _demoMonth,
      clock: () => DateTime(2026, 12, 22, 14, 20).add(sinceLaunch.elapsed),
      withdrawals: [
        Withdrawal(
          amount: 40000 * 100,
          toMyLinkCard: true,
          at: DateTime(2026, 12, 11, 18, 5),
        ),
      ],
    );
  }

  final SalaryMonth month;
  final DateTime Function() clock;

  /// Newest first.
  final List<Withdrawal> withdrawals;
  bool cardInWallet = false;

  DateTime get now => clock();
  int get earned => month.earned(now);
  int get withdrawn => withdrawals.fold(0, (sum, w) => sum + w.amount);
  int get available => month.available(now, withdrawn: withdrawn);
  int get cardBalance => withdrawals
      .where((w) => w.toMyLinkCard)
      .fold(0, (sum, w) => sum + w.amount);
  double get progress => earned / month.salary;

  void tick() => notifyListeners();

  void withdraw(int amount, {required bool toMyLinkCard}) {
    if (amount <= 0 || amount > available) {
      throw ArgumentError.value(amount, 'amount', 'must be in 1..$available');
    }
    withdrawals.insert(
      0,
      Withdrawal(amount: amount, toMyLinkCard: toMyLinkCard, at: now),
    );
    notifyListeners();
  }

  void addCardToWallet() {
    cardInWallet = true;
    notifyListeners();
  }
}

/// December 2026, Mon–Fri 9:00–18:00 with a lunch hour, 16 December is a holiday.
final _demoMonth = SalaryMonth(
  salary: 450000 * 100,
  advancePercent: 50,
  days: [
    for (var day = 1; day <= 31; day++)
      if (DateTime(2026, 12, day).weekday <= DateTime.friday && day != 16)
        WorkDay(
          start: DateTime(2026, 12, day, 9),
          end: DateTime(2026, 12, day, 18),
          breakStart: DateTime(2026, 12, day, 13),
          breakEnd: DateTime(2026, 12, day, 14),
          checkIn: switch (day) {
            8 => DateTime(2026, 12, day, 9, 25),
            <= 22 => DateTime(2026, 12, day, 8, 57),
            _ => null,
          },
          checkOut: day < 22 ? DateTime(2026, 12, day, 18, 4) : null,
        ),
  ],
);
