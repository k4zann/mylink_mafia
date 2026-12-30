import 'package:flutter/material.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../api/session.dart';
import '../theme.dart';
import 'auth_form.dart';

class RegisterPage extends StatefulWidget {
  const RegisterPage({required this.session, super.key});

  final Session session;

  @override
  State<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends State<RegisterPage> {
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  int? _positionId;
  late var _positions = widget.session.positions();

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AuthForm(
    title: 'Регистрация',
    submitLabel: 'Создать аккаунт',
    onSubmit: () => widget.session.register(
      name: _name.text.trim(),
      email: _email.text.trim(),
      password: _password.text,
      positionId: _positionId!,
    ),
    question: 'Уже есть аккаунт?',
    linkLabel: 'Войти',
    onLink: () => Navigator.of(context).pop(),
    fields: [
      AuthTextField(
        key: const ValueKey('Имя'),
        label: 'Имя',
        hint: 'Введите имя',
        icon: LucideIcons.user,
        controller: _name,
        validator: requiredText,
        autofillHint: AutofillHints.name,
        keyboardType: TextInputType.name,
        maxLength: 100,
      ),
      AuthTextField(
        key: const ValueKey('Email'),
        label: 'Email',
        hint: 'Введите почту',
        icon: LucideIcons.mail,
        controller: _email,
        validator: validEmail,
        autofillHint: AutofillHints.newUsername,
        keyboardType: TextInputType.emailAddress,
      ),
      AuthTextField(
        key: const ValueKey('Пароль'),
        label: 'Пароль',
        hint: 'Придумайте пароль',
        icon: LucideIcons.lock,
        controller: _password,
        validator: (value) => value!.length < 8 ? 'Не менее 8 символов' : null,
        autofillHint: AutofillHints.newPassword,
        maxLength: 128,
        isPassword: true,
      ),
      LabeledField(
        label: 'Должность',
        child: FutureBuilder(
          future: _positions,
          builder: (context, snapshot) {
            final isLoading = snapshot.connectionState != ConnectionState.done;
            if (snapshot.hasError && !isLoading) {
              return ShadButton.secondary(
                height: 48,
                onPressed: () =>
                    setState(() => _positions = widget.session.positions()),
                child: const Text('Список не загрузился. Повторить'),
              );
            }
            return DropdownButtonFormField<int>(
              initialValue: _positionId,
              isExpanded: true,
              items: [
                for (final position in snapshot.data ?? const [])
                  DropdownMenuItem(
                    value: position.id,
                    child: Text(position.name, overflow: TextOverflow.ellipsis),
                  ),
              ],
              onChanged: (id) => _positionId = id,
              validator: (id) => id == null ? 'Выберите должность' : null,
              style: ShadTheme.of(context).textTheme.p,
              dropdownColor: AppColors.surface,
              decoration: authDecoration(
                icon: LucideIcons.briefcase,
                hint: isLoading ? 'Загрузка…' : 'Выберите должность',
              ),
            );
          },
        ),
      ),
    ],
  );
}
