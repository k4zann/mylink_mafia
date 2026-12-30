import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:local_auth/local_auth.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../theme.dart';

/// Whether the user proved who they are.
typedef Unlock = Future<bool> Function(BuildContext context);

/// Face ID or fingerprint, with the device passcode as the fallback.
/// Browsers have no Face ID, so on web the scan is simulated.
Future<bool> unlockWithBiometrics(BuildContext context) async {
  if (kIsWeb) return _simulateScan(context);
  final toaster = ShadToaster.of(context);
  try {
    return await LocalAuthentication().authenticate(
      localizedReason: 'Подтвердите, что это вы, чтобы увидеть зарплату',
    );
  } on LocalAuthException catch (e) {
    if (e.code != LocalAuthExceptionCode.userCanceled) {
      toaster.show(
        const ShadToast.destructive(
          title: Text('Не удалось подтвердить личность'),
          description: Text('Проверьте Face ID и код-пароль в настройках'),
        ),
      );
    }
    return false;
  }
}

Future<bool> _simulateScan(BuildContext context) async =>
    await showShadDialog<bool>(
      context: context,
      builder: (_) => const _ScanDialog(),
    ) ??
    false;

class _ScanDialog extends StatefulWidget {
  const _ScanDialog();

  @override
  State<_ScanDialog> createState() => _ScanDialogState();
}

class _ScanDialogState extends State<_ScanDialog>
    with SingleTickerProviderStateMixin {
  late final _scan = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1500),
  );

  @override
  void initState() {
    super.initState();
    _scan.forward().whenComplete(() {
      // Closing the dialog during the scan already returned a refusal.
      if (mounted && (ModalRoute.of(context)?.isCurrent ?? false)) {
        Navigator.of(context).pop(true);
      }
    });
  }

  @override
  void dispose() {
    _scan.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ShadDialog(
    constraints: const BoxConstraints(maxWidth: 260),
    removeBorderRadiusWhenTiny: false,
    radius: BorderRadius.circular(16),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox.square(
          dimension: 72,
          child: AnimatedBuilder(
            animation: _scan,
            builder: (_, child) =>
                Opacity(opacity: .4 + .6 * _scan.value, child: child),
            child: const Icon(
              LucideIcons.scanFace,
              size: 72,
              color: AppColors.brand500,
            ),
          ),
        ),
        const SizedBox(height: 16),
        Text('Face ID', style: ShadTheme.of(context).textTheme.large),
        Text('Демо в браузере', style: ShadTheme.of(context).textTheme.muted),
      ],
    ),
  );
}
