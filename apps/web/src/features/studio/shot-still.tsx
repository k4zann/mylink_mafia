import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { JobDrawing } from "./jobs";
import { Picture } from "./picture";
import type { Figure, Shot } from "./story";

const LEFT: Record<Figure["side"], string> = {
  left: "left-[28%]",
  center: "left-1/2",
  right: "left-[72%]",
};

const HEIGHT: Record<Figure["size"], string> = {
  small: "bottom-[6%] h-[42%]",
  medium: "-bottom-[8%] h-[72%]",
  large: "-bottom-[25%] h-[92%]",
};

/** By the number of figures in the shot. */
const WIDTH = ["", "max-w-[80%]", "max-w-[48%]", "max-w-[36%]"];

/** A rough picture of a shot, before there is an animation. */
export function ShotStill({
  shot,
  drawings,
  words = false,
  className,
}: {
  shot: Shot;
  drawings: JobDrawing[];
  /** Also shows the headline and the line, for a large still. */
  words?: boolean;
  className?: string;
}) {
  const urlOf = (id: string) => drawings.find((d) => d.id === id)?.url;
  const place = urlOf(shot.place);
  return (
    <div
      className={cn(
        "dark @container relative aspect-9/16 shrink-0 overflow-hidden bg-muted text-foreground",
        className,
      )}
    >
      {place ? (
        <Picture src={place} alt="" className="absolute object-cover" />
      ) : (
        !words && (
          <ImageIcon
            className="absolute inset-0 m-auto size-5 text-muted-foreground"
            aria-hidden
          />
        )
      )}
      {shot.figures.map((figure, index) => {
        const url = urlOf(figure.drawing);
        return (
          url && (
            <Picture
              // biome-ignore lint/suspicious/noArrayIndexKey: the same drawing may appear twice
              key={index}
              src={url}
              alt=""
              className={cn(
                "absolute w-auto -translate-x-1/2 object-contain object-bottom",
                LEFT[figure.side],
                HEIGHT[figure.size],
                WIDTH[shot.figures.length],
              )}
            />
          )
        );
      })}
      {words && (
        <>
          <p className="absolute inset-x-[8%] top-[13%] text-center text-[12cqw] leading-tight font-black tracking-tight wrap-anywhere [paint-order:stroke_fill] [-webkit-text-stroke:0.16em_var(--background)]">
            {shot.headline}
          </p>
          <p className="absolute inset-x-0 bottom-0 bg-background/80 p-[5cqw] text-center text-[5cqw] leading-snug wrap-anywhere">
            {shot.line}
          </p>
        </>
      )}
    </div>
  );
}
