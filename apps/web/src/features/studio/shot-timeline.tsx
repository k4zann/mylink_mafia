import { PauseIcon, PlayIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Preview } from "./use-preview";

export function ShotTimeline({ preview }: { preview: Preview }) {
  const { shots, duration, time, playing, selected } = preview;
  const ready = shots.length > 0;
  return (
    <div className="flex items-center gap-2">
      <Button
        size="icon"
        className="size-11"
        disabled={!ready}
        aria-label={playing ? "Пауза" : "Смотреть"}
        onClick={preview.toggle}
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </Button>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <ol className="flex h-11 gap-0.5" aria-label="Кадры">
          {shots.map((start, index) => {
            const length = (shots[index + 1] ?? duration) - start;
            const played = Math.min(1, Math.max(0, (time - start) / length));
            return (
              <li key={start} className="min-w-0" style={{ flexGrow: length }}>
                <button
                  type="button"
                  aria-label={`Кадр ${index + 1}`}
                  aria-current={index === selected ? "true" : undefined}
                  onClick={() => preview.openShot(index)}
                  className="relative h-full w-full overflow-hidden rounded-sm border border-transparent bg-muted text-xs text-muted-foreground tabular-nums outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=true]:border-primary aria-[current=true]:font-medium aria-[current=true]:text-foreground"
                >
                  <span
                    className="absolute inset-0 origin-left bg-brand/30"
                    style={{ transform: `scaleX(${played})` }}
                    aria-hidden
                  />
                  <span className="relative">{index + 1}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <span className="text-xs text-muted-foreground tabular-nums">
        {clock(time)} / {clock(duration)}
      </span>
    </div>
  );
}

function clock(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
