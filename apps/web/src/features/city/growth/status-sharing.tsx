import { Switch } from "@base-ui/react/switch";
import { cityActions, useCityAction } from "../api";
import { Panel } from "../home/parts";

export function StatusSharing({ shares }: { shares: boolean }) {
  const share = useCityAction(cityActions.shareStatus);
  // The switch moves at once; an error moves it back.
  const checked = share.isPending ? share.variables : shares;
  return (
    <Panel className="sm:px-7">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor="shares-status" className="min-w-0 cursor-pointer">
          <span className="block font-medium">
            Показывать мой статус коллегам
          </span>
          <span className="block text-sm text-muted-foreground">
            На уровень и общую цель это не влияет
          </span>
        </label>
        <Switch.Root
          id="shares-status"
          checked={checked}
          disabled={share.isPending}
          onCheckedChange={(next) => share.mutate(next)}
          className="flex h-7 w-12 shrink-0 rounded-full bg-[#8592a8] p-0.5 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring data-checked:bg-brand motion-reduce:transition-none"
        >
          <Switch.Thumb className="size-6 rounded-full bg-white shadow-sm transition-transform data-checked:translate-x-5 motion-reduce:transition-none" />
        </Switch.Root>
      </div>
    </Panel>
  );
}
