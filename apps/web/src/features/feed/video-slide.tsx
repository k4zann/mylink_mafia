"use client";

import {
  CaptionsIcon,
  CaptionsOffIcon,
  CheckIcon,
  LinkIcon,
  type LucideIcon,
  PlayIcon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setPreferences, usePreferences } from "./preferences";
import { useMarkWatched, type Video } from "./queries";
import { nextChoice, type SubtitleChoice, subtitleAt } from "./subtitles";

const SUBTITLE_LABELS: Record<SubtitleChoice, string> = {
  ru: "Рус",
  kk: "Қаз",
  off: "Выкл",
};

export function VideoSlide({
  video,
  active,
  paused,
  hidden,
  soundBlocked,
  onTogglePause,
  onSoundBlocked,
  onSoundAllowed,
}: {
  video: Video;
  active: boolean;
  paused: boolean;
  hidden: boolean;
  soundBlocked: boolean;
  onTogglePause: () => void;
  onSoundBlocked: () => void;
  onSoundAllowed: () => void;
}) {
  const player = useRef<HTMLVideoElement>(null);
  const reported = useRef(video.watched);
  const [seconds, setSeconds] = useState(0);
  const [failed, setFailed] = useState(false);
  const [horizontal, setHorizontal] = useState(false);
  const { sound, subtitles } = usePreferences();
  const { mutate: markWatched } = useMarkWatched();
  const muted = !sound || soundBlocked;
  const subtitle = subtitleAt(video.subtitles, subtitles, seconds);
  // Neighbouring slides are drawn for swiping but must not catch the Tab key.
  const tabIndex = active ? 0 : -1;

  useEffect(() => {
    const element = player.current;
    if (!element || failed) return;
    element.muted = muted;
    if (!active) {
      element.pause();
      element.currentTime = 0;
    } else if (paused || hidden) {
      element.pause();
    } else {
      element.play().catch((error: unknown) => {
        // Browsers refuse sound until the user has clicked something on the page.
        const refused =
          error instanceof DOMException && error.name === "NotAllowedError";
        if (refused && !element.muted) onSoundBlocked();
      });
    }
  }, [active, paused, hidden, muted, failed, onSoundBlocked]);

  function showProgress(element: HTMLVideoElement) {
    setSeconds(element.currentTime);
    if (reported.current || element.currentTime < video.duration_seconds / 2)
      return;
    reported.current = true;
    markWatched(video.id, {
      onError: () => {
        reported.current = false;
      },
    });
  }

  function toggleSound() {
    setPreferences({ sound: muted });
    onSoundAllowed();
  }

  return (
    <>
      {/* biome-ignore lint/a11y/useMediaCaption: subtitles are drawn below, so the choice is kept between videos */}
      <video
        ref={player}
        src={video.video_url}
        poster={video.cover_url}
        className={cn(
          "size-full",
          horizontal ? "object-contain" : "object-cover",
        )}
        preload="auto"
        playsInline
        loop
        onLoadedMetadata={({ currentTarget: { videoWidth, videoHeight } }) =>
          setHorizontal(videoWidth > videoHeight)
        }
        onTimeUpdate={(event) => showProgress(event.currentTarget)}
        onError={() => setFailed(true)}
      />
      <button
        type="button"
        tabIndex={tabIndex}
        className="absolute inset-0 flex items-center justify-center outline-none focus-visible:inset-ring-3 focus-visible:inset-ring-ring"
        aria-label={paused ? "Смотреть" : "Пауза"}
        onClick={onTogglePause}
      >
        {active && paused && !failed && (
          <PlayIcon className="size-20 fill-current opacity-80 drop-shadow-lg" />
        )}
      </button>

      {failed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background p-6 text-center">
          <p role="alert">Не удалось загрузить видео.</p>
          <Button
            variant="outline"
            className="h-11"
            tabIndex={tabIndex}
            onClick={() => {
              player.current?.load();
              setFailed(false);
            }}
          >
            Повторить
          </Button>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-3 bg-linear-to-t from-black/75 to-transparent px-4 pt-24 pb-6">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {subtitle && (
            <p className="w-fit rounded-md bg-black/70 px-3 py-2 text-lg leading-snug text-balance">
              {subtitle}
            </p>
          )}
          <h2 className="text-lg leading-tight font-semibold text-balance">
            {video.title}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{video.author ?? "Создано ИИ"}</Badge>
            {video.topic && <Badge variant="secondary">{video.topic}</Badge>}
            {video.positions.map((position) => (
              <Badge key={position.id} variant="secondary">
                {position.name}
              </Badge>
            ))}
          </div>
        </div>
        <div className="pointer-events-auto flex shrink-0 flex-col gap-3">
          <SlideButton
            icon={muted ? VolumeXIcon : Volume2Icon}
            label={muted ? "Без звука" : "Звук"}
            description={muted ? "Включить звук" : "Выключить звук"}
            tabIndex={tabIndex}
            onClick={toggleSound}
          />
          <SlideButton
            icon={subtitles === "off" ? CaptionsOffIcon : CaptionsIcon}
            label={SUBTITLE_LABELS[subtitles]}
            description={`Субтитры: ${SUBTITLE_LABELS[subtitles]}. Переключить`}
            tabIndex={tabIndex}
            onClick={() => setPreferences({ subtitles: nextChoice(subtitles) })}
          />
          <CopyLinkButton videoId={video.id} tabIndex={tabIndex} />
        </div>
      </div>
    </>
  );
}

function CopyLinkButton({
  videoId,
  tabIndex,
}: {
  videoId: number;
  tabIndex: number;
}) {
  const [result, setResult] = useState<"copied" | "failed">();

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(undefined), 2000);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/videos/${videoId}`,
      );
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  const label =
    result === "copied" ? "Готово" : result === "failed" ? "Ошибка" : "Ссылка";
  return (
    <SlideButton
      icon={result === "copied" ? CheckIcon : LinkIcon}
      label={label}
      description={
        result === "copied"
          ? "Ссылка скопирована"
          : result === "failed"
            ? "Не удалось скопировать ссылку"
            : "Скопировать ссылку"
      }
      tabIndex={tabIndex}
      onClick={copy}
    />
  );
}

function SlideButton({
  icon: Icon,
  label,
  description,
  ...props
}: {
  icon: LucideIcon;
  label: string;
  description: string;
  tabIndex: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={description}
      className="flex w-14 flex-col items-center gap-1 rounded-lg py-1 text-xs font-medium drop-shadow-md outline-none focus-visible:ring-3 focus-visible:ring-ring"
      {...props}
    >
      <Icon className="size-7" />
      {label}
    </button>
  );
}
