"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { Video } from "./queries";
import { VideoSlide } from "./video-slide";

/**
 * One full-screen video at a time. `end` is a last slide; without it, `endless` repeats the list.
 * While not `shown`, it stops and keeps its place.
 */
export function FeedScroller({
  videos,
  shown = true,
  endless = false,
  end,
}: {
  videos: Video[];
  shown?: boolean;
  endless?: boolean;
  end?: React.ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  // Another browser tab is in front: stop, and continue when the user returns.
  const [hidden, setHidden] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const blockSound = useCallback(() => setSoundBlocked(true), []);

  // One more copy of the list is added shortly before the current one runs out.
  const laps =
    endless && videos.length > 1
      ? Math.floor((active + 2) / videos.length) + 1
      : 1;
  const slides = Array.from(
    { length: laps * videos.length },
    (_, index) => videos[index % videos.length],
  );

  function handleScroll({ currentTarget }: React.UIEvent<HTMLElement>) {
    if (!shown) return;
    const index = Math.round(
      currentTarget.scrollTop / currentTarget.clientHeight,
    );
    if (index === active) return;
    setActive(index);
    setPaused(false);
  }

  function togglePause() {
    // The first tap after the browser refused sound turns the sound on instead.
    if (soundBlocked) setSoundBlocked(false);
    else setPaused(!paused);
  }

  // A browser may forget how far a hidden element was scrolled.
  const returnToActive = useEffectEvent(() => {
    const element = scroller.current;
    element?.scrollTo({
      top: active * element.clientHeight,
      behavior: "instant",
    });
  });

  useLayoutEffect(() => {
    if (shown) returnToActive();
  }, [shown]);

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (!shown) return;
    const target = event.target as Element;
    if (target.closest("[role=dialog], input, select, textarea")) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const element = scroller.current;
      const index = active + (event.key === "ArrowDown" ? 1 : -1);
      element?.scrollTo({ top: index * element.clientHeight });
    } else if (event.key === " " && !target.closest("button, a")) {
      togglePause();
    } else {
      return;
    }
    event.preventDefault();
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => handleKey(event);
    const onVisibility = () => setHidden(document.hidden);
    onVisibility();
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div
      ref={scroller}
      onScroll={handleScroll}
      className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] motion-safe:scroll-smooth"
    >
      {slides.map((video, index) => (
        <section
          // The same video appears once per lap, so its id is not unique.
          // biome-ignore lint/suspicious/noArrayIndexKey: slides are only added at the end
          key={index}
          aria-label={video.title}
          aria-hidden={index !== active}
          className="relative h-full snap-start snap-always overflow-hidden"
        >
          {Math.abs(index - active) <= 1 && (
            <VideoSlide
              video={video}
              active={index === active}
              paused={paused}
              hidden={hidden || !shown}
              soundBlocked={soundBlocked}
              onTogglePause={togglePause}
              onSoundBlocked={blockSound}
              onSoundAllowed={() => setSoundBlocked(false)}
            />
          )}
        </section>
      ))}
      {end && (
        <section className="h-full snap-start snap-always">{end}</section>
      )}
    </div>
  );
}
