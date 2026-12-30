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

/// Screen state. The backend service replaces the mutations.
class SalaryStore extends ChangeNotifier {
  SalaryStore({
    required this.month,
    required this.clock,
    List<Withdrawal> withdrawals = const [],
  }) : withdrawals = [...withdrawals];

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
