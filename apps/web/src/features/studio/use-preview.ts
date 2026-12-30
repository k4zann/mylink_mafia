import { useEffect, useEffectEvent, useRef, useState } from "react";

type Timeline = { duration: number; shots: number[] };
type FromPage =
  | ({ type: "ready" } & Timeline)
  | { type: "time"; time: number; playing: boolean; shot: number };
type ToPage =
  { type: "hello" | "play" | "pause" } | { type: "seek"; time: number };

// The page reports the time about 10 times a second, so stop a shot slightly early.
const STOP_EARLY = 0.15;

export type Preview = ReturnType<typeof usePreview>;

/**
 * Controls the animation page in an iframe. When `url` changes, the old page stays visible until
 * the new one is ready, and then the selected shot plays again.
 */
export function usePreview(url: string | null) {
  const frames = useRef(new Map<string, HTMLIFrameElement>());
  // While a single shot plays, the selection must not move on to the next one.
  const onlyShot = useRef(false);
  const [shown, setShown] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<Timeline>({
    duration: 0,
    shots: [],
  });
  const [{ time, playing }, setPlayback] = useState({
    time: 0,
    playing: false,
  });
  const [selected, setSelected] = useState(0);
  if (url === null && shown !== null) setShown(null);

  function send(message: ToPage, frame = shown) {
    if (frame === null) return;
    frames.current
      .get(frame)
      ?.contentWindow?.postMessage(message, window.location.origin);
  }

  function playFrom(start: number, frame = shown) {
    send({ type: "seek", time: start }, frame);
    send({ type: "play" }, frame);
  }

  const receive = useEffectEvent((event: MessageEvent<FromPage>) => {
    if (event.origin !== window.location.origin) return;
    const source = [...frames.current].find(
      ([, frame]) => frame.contentWindow === event.source,
    )?.[0];
    const { data } = event;
    if (source === undefined) return;

    if (data.type === "ready" && source === url) {
      setTimeline(data);
      if (source === shown) return;
      setShown(source);
      if (shown === null) {
        setPlayback({ time: 0, playing: false });
      } else {
        onlyShot.current = true;
        playFrom(data.shots[selected] ?? 0, source);
      }
    }

    if (data.type === "time" && source === shown) {
      setPlayback(data);
      if (!onlyShot.current) setSelected(data.shot);
      else if (data.playing && data.time >= endOf(selected) - STOP_EARLY)
        send({ type: "pause" });
    }
  });

  useEffect(() => {
    const listener = (event: MessageEvent) => receive(event);
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, []);

  function endOf(shot: number): number {
    return timeline.shots[shot + 1] ?? Number.POSITIVE_INFINITY;
  }

  return {
    pages: [...new Set([shown, url])].filter((page) => page !== null),
    shown,
    ...timeline,
    time,
    playing,
    selected,
    /** Connects an iframe; use as its `ref`. */
    connect: (page: string) => (frame: HTMLIFrameElement) => {
      frames.current.set(page, frame);
      return () => {
        frames.current.delete(page);
      };
    },
    /** In case the page was ready before we listened. */
    greet: (page: string) => send({ type: "hello" }, page),
    toggle: () => {
      if (playing) return send({ type: "pause" });
      onlyShot.current = false;
      if (time >= timeline.duration - STOP_EARLY) playFrom(0);
      else send({ type: "play" });
    },
    /** Playback goes on from the shot; when paused, only this shot plays. */
    openShot: (shot: number) => {
      onlyShot.current = !playing;
      setSelected(shot);
      playFrom(timeline.shots[shot]);
    },
  };
}
