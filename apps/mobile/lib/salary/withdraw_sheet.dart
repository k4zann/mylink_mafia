import 'package:flutter/widgets.dart';
import 'package:shadcn_ui/shadcn_ui.dart';

import '../data/demo_data.dart';
import '../theme.dart';
import 'salary.dart';
import 'salary_api.dart';
import 'salary_store.dart';

/// Asks for an amount and a destination, then withdraws.
Future<void> withdraw(BuildContext context, SalaryStore store) async {
  final toaster = ShadToaster.of(context);
  final choice = await showShadSheet<({int amount, bool toMyLinkCard})>(
    context: context,
    side: ShadSheetSide.bottom,
    builder: (_) => _WithdrawSheet(
      maxTenge: store.available ~/ 100,
      hasMyLinkCard: store.card != null,
    ),
  );
  if (choice == null) return;
  try {
    await store.withdraw(choice.amount, toMyLinkCard: choice.toMyLinkCard);
  } on Exception catch (e) {
    final (title, details) = switch (e) {
      ApiRefusal(code: 'insufficient_available') => (
        'Сумма больше доступной',
        'Ничего не выведено, сумма обновлена',
      ),
      ApiRefusal() => ('Вывод отклонён', 'Ничего не выведено'),
      _ => (
        'Нет ответа от сервера',
        'Проверьте историю выводов, прежде чем повторить',
      ),
    };
    toaster.show(
      ShadToast.destructive(title: Text(title), description: Text(details)),
    );
    return;
  }
  toaster.show(
    ShadToast(
      title: Text('${money(choice.amount)} выведено'),
      description: Text(
        choice.toMyLinkCard
            ? 'На карту MyLink'
            : 'На карту банка $demoBankCard',
      ),
    ),
  );
}

class _WithdrawSheet extends StatefulWidget {
  const _WithdrawSheet({required this.maxTenge, required this.hasMyLinkCard});

  final int maxTenge;
  final bool hasMyLinkCard;

  @override
  State<_WithdrawSheet> createState() => _WithdrawSheetState();
}

class _WithdrawSheetState extends State<_WithdrawSheet> {
  late final _slider = ShadSliderController(initialValue: widget.maxTenge / 2);
  late bool _toMyLinkCard = widget.hasMyLinkCard;

  /// Whole 500 ₸ steps, except that the end of the slider is the full amount.
  int get _tenge {
    final value = _slider.value;
    if (value >= widget.maxTenge || widget.maxTenge < 500) {
      return widget.maxTenge;
    }
    return ((value / 500).round() * 500).clamp(500, widget.maxTenge);
  }

  @override
  void dispose() {
    _slider.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final text = ShadTheme.of(context).textTheme;
    return ShadSheet(
      radius: const BorderRadius.vertical(top: Radius.circular(20)),
      removeBorderRadiusWhenTiny: false,
      titleTextAlign: TextAlign.start,
      descriptionTextAlign: TextAlign.start,
      title: const Text('Вывести заработанное'),
      description: Text('Доступно ${money(widget.maxTenge * 100)}'),
      child: ListenableBuilder(
        listenable: _slider,
        builder: (context, _) => Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const SizedBox(height: 16),
            Text(
              money(_tenge * 100),
              style: text.h1.copyWith(color: AppColors.text),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            ShadSlider(
              controller: _slider,
              max: widget.maxTenge.toDouble(),
              semanticFormatterCallback: (_) => money(_tenge * 100),
            ),
            const SizedBox(height: 16),
            Row(
              spacing: 8,
              children: [
                for (final (label, share) in const [
                  ('25%', .25),
                  ('50%', .5),
                  ('Всё', 1.0),
                ])
                  Expanded(
                    child: ShadButton.secondary(
                      height: 44,
                      onPressed: () => _slider.value = widget.maxTenge * share,
                      child: Text(label),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 20),
            ShadRadioGroup<bool>(
              initialValue: _toMyLinkCard,
              spacing: 16,
              onChanged: (value) => setState(() => _toMyLinkCard = value!),
              items: [
                if (widget.hasMyLinkCard)
                  const ShadRadio(
                    value: true,
                    label: Text('Карта MyLink'),
                    sublabel: Text('Платить телефоном сразу'),
                  ),
                const ShadRadio(
                  value: false,
                  label: Text('Карта банка $demoBankCard'),
                  sublabel: Text('Обычный перевод'),
                ),
              ],
            ),
            const SizedBox(height: 24),
            ShadButton(
              height: 44,
              onPressed: () =>
                  Navigator.of(context)
                      .pop((amount: _tenge * 100, toMyLinkCard: _toMyLinkCard)),
              child: const Text('Подтвердить'),
            ),
          ],
        ),
      ),
    );
  }
}
