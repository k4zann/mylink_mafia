import { cn } from "@/lib/utils";

const PICTURES: Record<
  string,
  { background: string; drawing: React.ReactNode }
> = {
  coffee: {
    background: "#ffe9d2",
    drawing: (
      <>
        <path
          d="M38 14q-5 6 0 11t0 10M52 11q-5 6 0 12t0 12M66 14q-5 6 0 11t0 10"
          fill="none"
          stroke="#d9a877"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <ellipse cx="50" cy="84" rx="36" ry="6" fill="#f0c79b" />
        <path
          d="M71 48h6q9 0 9 9t-9 9h-8"
          fill="none"
          stroke="#e4572e"
          strokeWidth="5.5"
        />
        <path d="M26 42h48v22q0 18-18 18H44q-18 0-18-18z" fill="#ee7a62" />
        <path d="M26 42h12v38q-12-3-12-16z" fill="#f59a84" />
        <ellipse cx="50" cy="42" rx="24" ry="6.5" fill="#7a4a2b" />
        <ellipse cx="50" cy="42.5" rx="17" ry="3.5" fill="#a9713f" />
        <path
          d="M50 71l-6.5-6.5a4 4 0 0 1 6.5-4.5 4 4 0 0 1 6.5 4.5z"
          fill="#fff3e4"
        />
        <path
          d="M61 85q-2-15 13-17 16-1 18 15-4 5-8 0-7-7-14 1-4 6-9 1z"
          fill="#e0a04f"
        />
        <path
          d="M69 71l3 9M77 68v9M85 71l-3 8"
          stroke="#b87830"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </>
    ),
  },
  kindness: {
    background: "#ffe4ee",
    drawing: (
      <>
        <path
          d="M50 58 27 35.5a13.5 13.5 0 0 1 23-15 13.5 13.5 0 0 1 23 15z"
          fill="#ec5f8a"
        />
        <path
          d="M33 24q-6 4-3 10"
          fill="none"
          stroke="#f9a9c2"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M12 66q0-4 4-4h4v26h-4q-4 0-4-4z" fill="#4f8fd6" />
        <path
          d="M22 66q10-6 19 0l6 3h12q5 0 5 4t-5 4H47l20-1 13-8q6-3 8 1t-3 7L66 88q-4 2-9 2L22 86z"
          fill="#f0bf97"
        />
        <path
          d="M47 77h12"
          stroke="#cf9668"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </>
    ),
  },
  lunch: {
    background: "#def5e7",
    drawing: (
      <>
        <path
          d="M22 62v26M78 62v26"
          stroke="#a3703f"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect x="8" y="55" width="84" height="9" rx="4.5" fill="#c98f58" />
        <path
          d="M14 55h72l4 13q-6 5-12.5 0-6 5-12.5 0-6 5-12.5 0-6 5-12.5 0-6 5-12.5 0-6 5-12.5 0-5 4-9 0z"
          fill="#ffffff"
        />
        <path
          d="M43 27q-4 4 0 7.5t0 7M54 27q-4 4 0 7.5t0 7"
          fill="none"
          stroke="#9fd6b6"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M33 45h32v5q0 7-8 7H41q-8 0-8-7z" fill="#ee7a62" />
        <path
          d="M30 45h38"
          stroke="#c9543c"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="19" cy="50" r="5" fill="#f7c948" />
        <circle cx="25" cy="50" r="5" fill="#46a86f" />
        <path
          d="M12 55h20"
          stroke="#5a78d8"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M74 38h12l-2 9q-1 3-4 3t-4-3z" fill="#8fc3f5" />
        <path
          d="M80 50v5M76 56h8"
          stroke="#5a9ad6"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    ),
  },
  evening: {
    background: "#ece7fc",
    drawing: (
      <>
        <path d="M14 34q26-19 54-6L38 82q-3 4-6-1z" fill="#f7c948" />
        <path
          d="M13 36q27-21 56-7"
          fill="none"
          stroke="#d98a44"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <circle cx="32" cy="43" r="5.5" fill="#e4572e" />
        <circle cx="49" cy="41" r="5" fill="#e4572e" />
        <circle cx="37" cy="59" r="5" fill="#e4572e" />
        <path
          d="M42 50l4 3M27 53l1 4"
          stroke="#46a86f"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <g transform="rotate(12 69 68)">
          <rect x="53" y="52" width="32" height="32" rx="8" fill="#5a78d8" />
          <path d="M53 60q0-8 8-8h2v32h-2q-8 0-8-8z" fill="#425dba" />
          <g fill="#ffffff">
            <circle cx="61.5" cy="60.5" r="3" />
            <circle cx="76.5" cy="60.5" r="3" />
            <circle cx="69" cy="68" r="3" />
            <circle cx="61.5" cy="75.5" r="3" />
            <circle cx="76.5" cy="75.5" r="3" />
          </g>
        </g>
      </>
    ),
  },
};

/** A small drawing of the real thing. */
export function RewardPicture({
  reward,
  className,
}: {
  reward: string;
  className?: string;
}) {
  const { background, drawing } = PICTURES[reward] ?? PICTURES.coffee;
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn("block shrink-0 rounded-2xl", className)}
      style={{ backgroundColor: background }}
      aria-hidden="true"
    >
      {drawing}
    </svg>
  );
}
