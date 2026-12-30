/**
 * Messages show under the city's header, which is taller than the bar on other pages
 * of a phone. `shift` moves them sideways to the middle of the part without panels.
 */
export function ToastPlace({ shift }: { shift?: number }) {
  return (
    <style>
      {shift === undefined
        ? "[data-sonner-toaster]{--mobile-offset-top:124px!important}"
        : `@media (min-width:64rem){[data-sonner-toaster][data-x-position=center]{left:calc(50% + ${shift}px)}}`}
    </style>
  );
}
