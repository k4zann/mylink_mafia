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
        <ellipse cx="50" cy="83" rx="37" ry="6" fill="#b5e3c8" />
        <circle cx="35" cy="42" r="12" fill="#ef6a4f" />
        <circle cx="62" cy="40" r="13" fill="#f7c948" />
        <circle cx="49" cy="35" r="12" fill="#46a86f" />
        <path
          d="M44 34q5-9 11-9M49 38q1-8 0-12"
          fill="none"
          stroke="#2f8353"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path d="M17 48h66q0 32-26 34H43Q17 80 17 48z" fill="#ffffff" />
        <path d="M17 48h13q1 25 16 34h-3Q17 80 17 48z" fill="#e4edf8" />
        <path
          d="M78 14 62 50M86 18 67 50"
          stroke="#a3703f"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </>
    ),
  },
  book: {
    background: "#e0ecff",
    drawing: (
      <>
        <ellipse cx="50" cy="85" rx="36" ry="5" fill="#bfd4f7" />
        <path d="M22 66h54q6 0 6 8t-6 8H22q-6 0-6-8t6-8z" fill="#f7c948" />
        <path d="M24 70h55v8H24q-3 0-3-4t3-4z" fill="#fffaf0" />
        <path d="M30 18h42q5 0 5 5v43H30q-7 0-7-7V25q0-7 7-7z" fill="#5a78d8" />
        <path d="M30 18h4v41h-4q-5 0-7 3V25q0-7 7-7z" fill="#425dba" />
        <path d="M30 59h47v7H30q-4 0-4-3.5t4-3.5z" fill="#fffaf0" />
        <rect x="42" y="28" width="26" height="4.5" rx="2.2" fill="#ffffff" />
        <rect x="42" y="37" width="17" height="4.5" rx="2.2" fill="#a9bcf2" />
        <path d="M64 59h7v15l-3.5-3-3.5 3z" fill="#ee7a62" />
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
