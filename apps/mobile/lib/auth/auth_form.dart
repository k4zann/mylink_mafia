import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../api/session.dart';
import '../theme.dart';

const _emptyField = 'Заполните это поле';

String? requiredText(String? value) =>
    (value ?? '').trim().isEmpty ? _emptyField : null;

String? validEmail(String? value) =>
    requiredText(value) ??
    (RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(value!.trim())
        ? null
        : 'Введите корректный адрес почты');

/// The layout of the MyLink Team sign-in screen, shared by signing in and registering.
class AuthForm extends StatefulWidget {
  const AuthForm({
    required this.title,
    required this.fields,
    required this.submitLabel,
    required this.onSubmit,
    required this.question,
    required this.linkLabel,
    required this.onLink,
    super.key,
  });

  final String title;
  final List<Widget> fields;
  final String submitLabel;

  /// Runs only when every field is valid. A failure is shown above the button.
  final Future<void> Function() onSubmit;
  final String question, linkLabel;
  final VoidCallback onLink;

  @override
  State<AuthForm> createState() => _AuthFormState();
}

class _AuthFormState extends State<AuthForm> {
  final _form = GlobalKey<FormState>();
  bool _isSending = false;
  String? _error;

  Future<void> _submit() async {
    if (_isSending) return;
    if (!_form.currentState!.validate()) {
      return setState(() => _error = null);
    }
    FocusScope.of(context).unfocus();
    setState(() {
      _isSending = true;
      _error = null;
    });
    String? error;
    try {
      await widget.onSubmit();
      TextInput.finishAutofillContext();
    } on Exception catch (e) {
      error =
          (e is ApiRefusal ? e.message : null) ??
          'Сервис временно недоступен. Попробуйте ещё раз позже.';
    }
    if (!mounted) return;
    setState(() {
      _isSending = false;
      _error = error;
    });
  }

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return Scaffold(
      backgroundColor: AppColors.surface,
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(
                  height: 56,
                  child: Center(
                    child: Text(
                      'MyLink',
                      style: text.h4.copyWith(color: AppColors.primary),
                    ),
                  ),
                ),
                Expanded(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(16, 24, 16, 16),
                    child: Form(
                      key: _form,
                      child: AutofillGroup(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          spacing: 16,
                          children: [
                            Semantics(
                              header: true,
                              child: Text(widget.title, style: text.h4),
                            ),
                            ...widget.fields,
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (_error case final error?)
                        Container(
                          margin: const EdgeInsets.only(bottom: 12),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppColors.dangerLight,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Semantics(
                            liveRegion: true,
                            child: Text(
                              error,
                              style: text.small.copyWith(
                                color: AppColors.danger,
                              ),
                            ),
                          ),
                        ),
                      ShadButton(
                        height: 48,
                        enabled: !_isSending,
                        onPressed: _submit,
                        child: Text(widget.submitLabel),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  child: Wrap(
                    alignment: WrapAlignment.center,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Text(
                        widget.question,
                        style: text.small.copyWith(color: AppColors.icon),
                      ),
                      ShadButton.link(
                        padding: const EdgeInsets.symmetric(horizontal: 4),
                        onPressed: _isSending ? null : widget.onLink,
                        child: Text(widget.linkLabel),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// A label above an input, as in MyLink Team. Every field is required.
class LabeledField extends StatelessWidget {
  const LabeledField({required this.label, required this.child, super.key});

  final String label;
  final Widget child;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 4,
    children: [
      Text.rich(
        TextSpan(
          text: label,
          children: const [
            TextSpan(
              text: ' *',
              style: TextStyle(color: AppColors.danger),
            ),
          ],
        ),
        style: ShadTheme.of(context).textTheme.small
            .copyWith(fontSize: 12, fontWeight: FontWeight.w600),
      ),
      child,
    ],
  );
}

InputDecoration authDecoration({
  required IconData icon,
  required String hint,
  Widget? suffix,
}) {
  OutlineInputBorder border(Color color) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(12),
    borderSide: BorderSide(color: color),
  );
  return InputDecoration(
    hintText: hint,
    hintStyle: const TextStyle(
      color: AppColors.icon,
      fontWeight: FontWeight.w400,
    ),
    errorStyle: const TextStyle(color: AppColors.danger, fontSize: 12),
    contentPadding: const EdgeInsets.symmetric(vertical: 12),
    prefixIcon: Icon(icon, size: 20, color: AppColors.icon),
    suffixIcon: suffix,
    enabledBorder: border(AppColors.border),
    disabledBorder: border(AppColors.border),
    focusedBorder: border(AppColors.primary),
    errorBorder: border(AppColors.danger),
    focusedErrorBorder: border(AppColors.danger),
  );
}

class AuthTextField extends StatefulWidget {
  const AuthTextField({
    required this.label,
    required this.hint,
    required this.icon,
    required this.controller,
    required this.validator,
    required this.autofillHint,
    this.keyboardType,
    this.maxLength,
    this.isPassword = false,
    super.key,
  });

  final String label, hint, autofillHint;
  final IconData icon;
  final TextEditingController controller;
  final FormFieldValidator<String> validator;
  final TextInputType? keyboardType;
  final int? maxLength;
  final bool isPassword;

  @override
  State<AuthTextField> createState() => _AuthTextFieldState();
}

class _AuthTextFieldState extends State<AuthTextField> {
  late bool _isHidden = widget.isPassword;

  @override
  Widget build(BuildContext context) => LabeledField(
    label: widget.label,
    child: Semantics(
      label: widget.label,
      child: TextFormField(
        controller: widget.controller,
        validator: widget.validator,
        obscureText: _isHidden,
        autocorrect: !widget.isPassword,
        enableSuggestions: !widget.isPassword,
        keyboardType: widget.keyboardType,
        textInputAction: TextInputAction.next,
        autofillHints: [widget.autofillHint],
        inputFormatters: [LengthLimitingTextInputFormatter(widget.maxLength)],
        style: ShadTheme.of(context).textTheme.p,
        decoration: authDecoration(
          icon: widget.icon,
          hint: widget.hint,
          suffix: widget.isPassword
              ? IconButton(
                  tooltip: _isHidden ? 'Показать пароль' : 'Скрыть пароль',
                  icon: Icon(
                    _isHidden ? LucideIcons.eye : LucideIcons.eyeOff,
                    size: 20,
                    color: AppColors.icon,
                  ),
                  onPressed: () => setState(() => _isHidden = !_isHidden),
                )
              : null,
        ),
      ),
    ),
  );
}
