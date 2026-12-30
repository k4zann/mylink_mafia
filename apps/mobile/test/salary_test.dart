import 'package:flutter_test/flutter_test.dart';
import 'package:mylink_salary/salary/salary.dart';

WorkDay day(int d, {DateTime? checkIn, DateTime? checkOut}) => WorkDay(
  start: DateTime(2026, 12, d, 9),
  end: DateTime(2026, 12, d, 18),
  breakStart: DateTime(2026, 12, d, 13),
  breakEnd: DateTime(2026, 12, d, 14),
  checkIn: checkIn,
  checkOut: checkOut,
);

DateTime at(int d, int h, [int m = 0]) => DateTime(2026, 12, d, h, m);

void main() {
  test('counts only time inside the shift, without the break', () {
    final d = day(1, checkIn: at(1, 8), checkOut: at(1, 20));
    expect(d.worked(at(2, 9)), const Duration(hours: 8));
    expect(
      day(1, checkIn: at(1, 9, 30)).worked(at(1, 13, 30)),
      const Duration(hours: 3, minutes: 30),
    );
  });

  test('a mark outside the shift earns nothing', () {
    expect(day(1, checkIn: at(1, 8)).worked(at(1, 8, 30)), Duration.zero);
    expect(day(1, checkIn: at(1, 19)).worked(at(1, 20)), Duration.zero);
  });

  test('a past day without a check-out is unpaid', () {
    expect(day(1, checkIn: at(1, 9)).worked(at(2, 12)), Duration.zero);
  });

  test('earned is proportional to hours, available is capped', () {
    final month = SalaryMonth(
      salary: 20000000,
      advancePercent: 50,
      days: [
        day(1, checkIn: at(1, 9), checkOut: at(1, 18)),
        day(2, checkIn: at(2, 9)),
      ],
    );
    final now = at(2, 13);
    expect(month.earned(now), 15000000);
    expect(month.available(now, withdrawn: 0), 7500000);
    expect(month.available(now, withdrawn: 7000000), 500000);
    expect(month.available(now, withdrawn: 9000000), 0);
    expect(month.earned(at(2, 23)), month.salary);
  });

  test('a late shift resets the streak and future shifts are ignored', () {
    final month = SalaryMonth(
      salary: 1,
      advancePercent: 50,
      days: [
        day(1, checkIn: at(1, 9), checkOut: at(1, 18)),
        day(2, checkIn: at(2, 9, 1), checkOut: at(2, 18)),
        day(3, checkIn: at(3, 9), checkOut: at(3, 18)),
        day(4, checkIn: at(4, 8, 50)),
        day(5),
      ],
    );
    expect(month.streak(at(4, 12)), 2);
  });

  test('formats money', () {
    expect(money(123456789, tiyn: true), '1\u00A0234\u00A0567,89\u00A0₸');
    expect(money(5), '0\u00A0₸');
  });
}
