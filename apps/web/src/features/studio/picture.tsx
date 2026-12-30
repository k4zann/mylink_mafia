import { cn } from "@/lib/utils";

/** Shows that the picture behind it has no background. */
export const CHECKERED =
  "bg-[image:conic-gradient(var(--muted)_25%,transparent_0_50%,var(--muted)_0_75%,transparent_0)] bg-size-[1.25rem_1.25rem]";

/** The API serves these files at their final size and only to signed-in users. */
export function Picture({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    // biome-ignore lint/performance/noImgElement: next/image has nothing to optimize here
    <img
      src={src}
      alt={alt}
      className={cn("size-full", className)}
      draggable={false}
    />
  );
}
