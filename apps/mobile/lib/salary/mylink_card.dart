import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../theme.dart';
import '../widgets/app_card.dart';
import 'salary.dart';
import 'salary_api.dart';
import 'salary_store.dart';

class MyLinkCard extends StatelessWidget {
  const MyLinkCard({required this.store, required this.card, super.key});

  final SalaryStore store;
  final SalaryCardInfo card;

  Future<void> _addToWallet(BuildContext context, String wallet) async {
    final toaster = ShadToaster.of(context);
    try {
      await store.addCardToWallet();
      toaster.show(
        ShadToast(
          title: Text('Карта добавлена в $wallet'),
          description: const Text('Демо: реальная карта не выпущена'),
        ),
      );
    } on Exception {
      toaster.show(
        const ShadToast.destructive(
          title: Text('Не удалось добавить карту'),
          description: Text('Попробуйте ещё раз'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    final wallet = Theme.of(context).platform == TargetPlatform.iOS
        ? 'Apple Pay'
        : 'Google Pay';
    return AppCard(
      icon: LucideIcons.creditCard,
      title: 'Карта MyLink',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            height: 180,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [AppColors.primary, AppColors.purple],
              ),
              borderRadius: BorderRadius.circular(16),
            ),
            child: DefaultTextStyle(
              style: text.small.copyWith(color: AppColors.surface),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Expanded(child: Text('MyLink')),
                      Icon(LucideIcons.nfc, color: AppColors.surface),
                    ],
                  ),
                  const Spacer(),
                  const Text('Баланс'),
                  Text(
                    money(card.balance),
                    style: text.h2.copyWith(color: AppColors.surface),
                  ),
                  const Spacer(),
                  Text('•• ${card.last4}   $demoName'),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          ShadButton.outline(
            height: 44,
            enabled: !card.inWallet && !store.isBusy,
            leading: Icon(
              card.inWallet ? LucideIcons.check : LucideIcons.plus,
              size: 18,
            ),
            onPressed: () => _addToWallet(context, wallet),
            child: Text(
              card.inWallet ? 'Добавлена в $wallet' : 'Добавить в $wallet',
            ),
          ),
        ],
      ),
    );
  }
}
