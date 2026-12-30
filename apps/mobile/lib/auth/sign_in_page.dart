import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../api/session.dart';
import 'auth_form.dart';
import 'register_page.dart';

class SignInPage extends StatefulWidget {
  const SignInPage({required this.session, super.key});

  final Session session;

  @override
  State<SignInPage> createState() => _SignInPageState();
}

class _SignInPageState extends State<SignInPage> {
  final _email = TextEditingController();
  final _password = TextEditingController();

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  void _explainReset() => showShadDialog<void>(
    context: context,
    builder: (context) => ShadDialog(
      title: const Text('Забыли пароль?'),
      description: const Text(
        'Новый пароль задаёт администратор. Обратитесь к нему, '
        'а затем войдите с новым паролем.',
      ),
      actions: [
        ShadButton(
          height: 44,
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Понятно'),
        ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) => AuthForm(
    title: 'Войти в аккаунт',
    submitLabel: 'Войти',
    onSubmit: () => widget.session.signIn(_email.text.trim(), _password.text),
    question: 'Нет аккаунта?',
    linkLabel: 'Зарегистрируйтесь',
    onLink: () => Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => RegisterPage(session: widget.session),
      ),
    ),
    fields: [
      AuthTextField(
        key: const ValueKey('Email'),
        label: 'Email',
        hint: 'Введите почту',
        icon: LucideIcons.mail,
        controller: _email,
        validator: validEmail,
        autofillHint: AutofillHints.username,
        keyboardType: TextInputType.emailAddress,
      ),
      AuthTextField(
        key: const ValueKey('Пароль'),
        label: 'Пароль',
        hint: 'Введите ваш пароль',
        icon: LucideIcons.lock,
        controller: _password,
        validator: (value) => value!.isEmpty ? requiredText('') : null,
        autofillHint: AutofillHints.password,
        isPassword: true,
      ),
      Align(
        alignment: Alignment.centerRight,
        child: ShadButton.link(
          padding: EdgeInsets.zero,
          onPressed: _explainReset,
          child: const Text('Забыли пароль?'),
        ),
      ),
    ],
  );
}
