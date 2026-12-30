import 'package:shadcn_ui/shadcn_ui.dart';

import '../salary/salary.dart';
import '../salary/salary_store.dart';

// Every made-up value in the app is in this file.

const demoName = 'Алия Сериккызы';
const demoCompany = 'My Link';
const demoDate = '22 декабря, вторник';
const demoCheckIn = '08:57';
const demoSchedule = 'График с 09:00 до 18:00';
const demoBankCard = '•• 4821';
const demoMyLinkCard = '•• 2027';

const demoNews = [
  (LucideIcons.gift, 'График работы в праздники', 'Объявления', '21 дек'),
  (LucideIcons.partyPopper, 'Новогодний корпоратив', 'Мероприятия', '18 дек'),
  (LucideIcons.briefcase, 'Открыты новые вакансии', 'Вакансии', '15 дек'),
];

/// Starts mid-shift on a fixed date, so the counter always runs during a demo.
SalaryStore demoSalaryStore() {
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
