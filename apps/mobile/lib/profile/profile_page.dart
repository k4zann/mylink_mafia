import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../api/session.dart';
import '../widgets/app_card.dart';
import '../widgets/top_bar.dart';

/// The «Профиль» tab.
class ProfilePage extends StatefulWidget {
  const ProfilePage({required this.session, super.key});

  final Session session;

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  late final _user = widget.session.user!;
  bool _isSigningOut = false;

  Future<void> _signOut() async {
    final toaster = ShadToaster.of(context);
    setState(() => _isSigningOut = true);
    try {
      await widget.session.signOut();
    } on Exception {
      if (!mounted) return;
      setState(() => _isSigningOut = false);
      toaster.show(
        const ShadToast.destructive(
          title: Text('Не удалось выйти'),
          description: Text('Проверьте связь и попробуйте ещё раз'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return Column(
      children: [
        TopBar(
          child: Center(child: Text('Профиль', style: text.large)),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              AppCard(
                icon: LucideIcons.circleUser,
                title: _user.name,
                subtitle: _user.position,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(_user.email, style: text.muted),
                    const SizedBox(height: 12),
                    ShadButton.secondary(
                      height: 44,
                      enabled: !_isSigningOut,
                      leading: const Icon(LucideIcons.logOut, size: 18),
                      onPressed: _signOut,
                      child: const Text('Выйти'),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
