import 'dart:async';

import 'package:flutter/foundation.dart';

import 'salary.dart';
import 'salary_api.dart';

/// The last server answer, counted up locally between requests.
class SalaryStore extends ChangeNotifier {
  SalaryStore(this._api, {required this.cardholder});

  final SalaryApi _api;

  /// The name on the MyLink card.
  final String cardholder;
  SalarySnapshot? _snapshot;
  final _sinceLoad = Stopwatch();
  int _lastLoad = 0;
  int _running = 0;
  bool _isDisposed = false;

  /// Everything below [isBusy] may be read only once this is true.
  bool get isLoaded => _snapshot != null;

  /// The data may be behind the server: never loaded, a reload failed, or a change was just sent.
  bool isStale = true;

  bool get isBusy => _running > 0;

  SalaryMonth get month => _snapshot!.month;

  /// Newest first.
  List<Withdrawal> get withdrawals => _snapshot!.withdrawals;
  SalaryCardInfo? get card => _snapshot!.card;

  DateTime get now => _snapshot!.serverTime.add(_sinceLoad.elapsed);
  int get earned => month.earned(now);
  int get withdrawn => withdrawals.fold(0, (sum, w) => sum + w.amount);
  int get available => month.available(now, withdrawn: withdrawn);
  double get progress => earned / month.salary;

  // Not on stale data: a withdrawal without an answer may have gone through.
  bool get canWithdraw => !isStale && !isBusy && available >= 100;

  void tick() => notifyListeners();

  @override
  void dispose() {
    _isDisposed = true;
    super.dispose();
  }

  // Answers may still arrive after the user has signed out.
  @override
  void notifyListeners() {
    if (!_isDisposed) super.notifyListeners();
  }

  Future<void> load() => _track(() async {
    final load = ++_lastLoad;
    try {
      final snapshot = await _api.current();
      if (load != _lastLoad) return; // a newer request replaced this one
      _snapshot = snapshot;
      _sinceLoad
        ..reset()
        ..start();
      isStale = false;
    } on Exception catch (e) {
      debugPrint('Salary was not loaded: $e');
      if (load == _lastLoad) isStale = true;
    }
  });

  Future<void> withdraw(int amount, {required bool toMyLinkCard}) =>
      _change(() => _api.withdraw(amount, toMyLinkCard: toMyLinkCard));

  Future<void> addCardToWallet() => _change(_api.addCardToWallet);

  /// Sends a change, then reloads whether or not it succeeded.
  Future<void> _change(Future<void> Function() send) => _track(() async {
    isStale = true;
    try {
      await send();
    } finally {
      unawaited(load());
    }
  });

  Future<void> _track(Future<void> Function() work) async {
    _running++;
    notifyListeners();
    try {
      await work();
    } finally {
      _running--;
      notifyListeners();
    }
  }
}
