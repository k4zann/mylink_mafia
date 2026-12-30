import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../theme.dart';

/// Shown while the app finds out who is signed in, and when it could not.
class StartPage extends StatelessWidget {
  const StartPage({this.onRetry, super.key});

  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: AppColors.surface,
    body: Center(
      child: onRetry == null
          ? const CircularProgressIndicator(color: AppColors.primary)
          : Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Нет связи с сервером',
                  style: ShadTheme.of(context).textTheme.large,
                ),
                const SizedBox(height: 16),
                ShadButton.secondary(
                  height: 44,
                  onPressed: onRetry,
                  child: const Text('Повторить'),
                ),
              ],
            ),
    ),
  );
}
