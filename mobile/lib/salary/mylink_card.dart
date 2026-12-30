import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../theme.dart';
import '../widgets/app_card.dart';
import 'salary.dart';
import 'salary_store.dart';

class MyLinkCard extends StatelessWidget {
  const MyLinkCard({required this.store, super.key});

  final SalaryStore store;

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
                colors: [AppColors.brand500, AppColors.brand700],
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
                    money(store.cardBalance),
                    style: text.h2.copyWith(color: AppColors.surface),
                  ),
                  const Spacer(),
                  const Text('$demoMyLinkCard   $demoName'),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          ShadButton.outline(
            height: 48,
            enabled: !store.cardInWallet,
            leading: Icon(
              store.cardInWallet ? LucideIcons.check : LucideIcons.plus,
              size: 18,
            ),
            onPressed: () {
              store.addCardToWallet();
              ShadToaster.of(context).show(
                ShadToast(
                  title: Text('Карта добавлена в $wallet'),
                  description: const Text('Демо: реальная карта не выпущена'),
                ),
              );
            },
            child: Text(
              store.cardInWallet ? 'Добавлена в $wallet' : 'Добавить в $wallet',
            ),
          ),
        ],
      ),
    );
  }
}
