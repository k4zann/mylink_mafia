/// One planned shift and its marks. The break is not paid.
class WorkDay {
  const WorkDay({
    required this.start,
    required this.end,
    required this.breakStart,
    required this.breakEnd,
    this.checkIn,
    this.checkOut,
  });

  final DateTime start, end, breakStart, breakEnd;
  final DateTime? checkIn, checkOut;

  bool get isLate => checkIn?.isAfter(start) ?? false;

  Duration get planned => _paid(start, end);

  bool isOn(DateTime date) =>
      start.year == date.year &&
      start.month == date.month &&
      start.day == date.day;

  /// Time worked inside the planned shift. A past day without a check-out is unpaid.
  Duration worked(DateTime now) {
    final from = checkIn;
    final to = checkOut ?? (isOn(now) ? now : null);
    if (from == null || to == null) return Duration.zero;
    return _paid(
      from.isAfter(start) ? from : start,
      to.isBefore(end) ? to : end,
    );
  }

  Duration _paid(DateTime from, DateTime to) =>
      _overlap(from, to, start, end) - _overlap(from, to, breakStart, breakEnd);
}

Duration _overlap(DateTime a1, DateTime a2, DateTime b1, DateTime b2) {
  final from = a1.isAfter(b1) ? a1 : b1;
  final to = a2.isBefore(b2) ? a2 : b2;
  return to.isAfter(from) ? to.difference(from) : Duration.zero;
}

/// Monthly salary paid in proportion to worked hours. Money is in tiyn (1/100 ₸), before tax.
class SalaryMonth {
  const SalaryMonth({
    required this.salary,
    required this.advancePercent,
    required this.days,
  });

  final int salary;

  /// Share of the earned amount that can be taken before payday.
  final int advancePercent;

  /// Planned shifts, oldest first.
  final List<WorkDay> days;

  Duration get norm => days.fold(Duration.zero, (sum, d) => sum + d.planned);

  Duration worked(DateTime now) =>
      days.fold(Duration.zero, (sum, d) => sum + d.worked(now));

  int earned(DateTime now) => _pay(worked(now));

  int earnedOn(WorkDay day, DateTime now) => _pay(day.worked(now));

  int available(DateTime now, {required int withdrawn}) {
    final left = earned(now) * advancePercent ~/ 100 - withdrawn;
    return left > 0 ? left : 0;
  }

  /// Shifts in a row, up to now, that started on time.
  int streak(DateTime now) => days.reversed
      .skipWhile((d) => d.start.isAfter(now))
      .takeWhile((d) => d.checkIn != null && !d.isLate)
      .length;

  // Seconds, not microseconds: on web an int is exact only up to 2^53.
  int _pay(Duration time) =>
      norm == Duration.zero ? 0 : salary * time.inSeconds ~/ norm.inSeconds;
}

/// `1 234 567 ₸`, or `1 234 567,89 ₸` with [tiyn].
String money(int amount, {bool tiyn = false}) {
  final whole = (amount ~/ 100).toString().replaceAllMapped(
    RegExp(r'\B(?=(\d{3})+$)'),
    (_) => '\u00A0',
  );
  final cents = (amount % 100).toString().padLeft(2, '0');
  return '$whole${tiyn ? ',$cents' : ''}\u00A0₸';
}
