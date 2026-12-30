import { useEffect, useEffectEvent, useState } from "react";
import type { JobDetail } from "./jobs";
import { useSaveStory } from "./queries";
import { linesChanged, type Story, storyError } from "./story";

const CHOICE_MS = 150;
const TYPING_MS = 900;

export type StoryEditor = ReturnType<typeof useStoryEditor>;

/**
 * Keeps the edits apart from the polled job. They are saved by themselves, unless that would
 * throw away the recorded voice: then the admin decides when.
 */
export function useStoryEditor(job: JobDetail) {
  const mutation = useSaveStory(job.id);
  const [edits, setEdits] = useState<{
    story: Story;
    saved: boolean;
    delay: number;
  } | null>(null);
  const [revision, setRevision] = useState(0);

  const story = edits?.story ?? job.story;
  const dirty = edits !== null && !edits.saved;
  const error = dirty ? storyError(edits.story) : undefined;
  const needsVoice =
    dirty &&
    job.story !== null &&
    job.preview_url !== null &&
    linesChanged(job.story, edits.story);
  const autosaveDelay =
    dirty && !error && !needsVoice ? edits.delay : undefined;

  /** Returns the job as it is after saving, or nothing if the edits could not be saved. */
  async function save(): Promise<JobDetail | undefined> {
    if (!edits || edits.saved) return job;
    if (error) return;
    const sent = edits.story;
    let saved: JobDetail;
    try {
      saved = await mutation.mutateAsync(sent);
    } catch {
      return;
    }
    // The text stays as it was typed: the API trims it, which would fight with the typing.
    setEdits(
      (current) => current && { ...current, saved: current.story === sent },
    );
    setRevision((count) => count + 1);
    return saved;
  }

  const autosave = useEffectEvent(save);
  // biome-ignore lint/correctness/useExhaustiveDependencies: every edit starts the delay again
  useEffect(() => {
    if (autosaveDelay === undefined) return;
    const timer = setTimeout(autosave, autosaveDelay);
    return () => clearTimeout(timer);
  }, [autosaveDelay, edits?.story]);

  return {
    story,
    dirty,
    error,
    needsVoice,
    /** Grows with every save, for the preview to reload. */
    revision,
    saving: mutation.isPending,
    saveError: dirty ? mutation.error : null,
    /** A choice is saved almost at once. */
    change: (next: Story) =>
      setEdits({ story: next, saved: false, delay: CHOICE_MS }),
    /** Typing is saved after a pause. */
    type: (next: Story) =>
      setEdits({ story: next, saved: false, delay: TYPING_MS }),
    save,
    /** Shows the story from the API again. */
    reset: () => {
      setEdits(null);
      mutation.reset();
    },
  };
}
