import { shade } from "./avatar-colors";
import { TIE } from "./avatar-outfit";

const INK = "#1d2333";
const RED = "#c94a53";

/** What hangs on the chest or the back. It is drawn under the head. */
export function BodyAccessory({ kind }: { kind: string }) {
  switch (kind) {
    case "medal":
      return (
        <>
          <path d="M37 70l5 0 5 14h-4zM52 70h-5l-4 14h4z" fill="#e2483c" />
          <circle cx="45" cy="88" r="7" fill="#d99a1b" />
          <circle cx="45" cy="88" r="5" fill="#ffd257" />
          <path
            d="M45 84.7l1 2.2 2.4.3-1.7 1.7.4 2.4-2.1-1.2-2.1 1.2.4-2.4-1.7-1.7 2.4-.3z"
            fill="#d99a1b"
          />
        </>
      );
    case "badge":
      return (
        <>
          <path d="M58 72v14" stroke="#1d5fae" strokeWidth="2.4" />
          <rect
            x="52.5"
            y="85"
            width="11"
            height="12"
            rx="1.8"
            fill="#f7f9fc"
          />
          <rect x="54.5" y="88.5" width="7" height="3" fill="#1d7fe0" />
        </>
      );
    case "tie":
      return <path d={TIE} fill={RED} />;
    case "scarf":
      return (
        <>
          <path d="M34 73q16 9 32 0l-2-7H36z" fill="#e4633f" />
          <path d="M54 76h9v15q-4.5 3-9 0z" fill={shade("#e4633f", -0.14)} />
        </>
      );
    case "backpack":
      return (
        <>
          <path
            d="M24 74q0-6 6-6h3v6zM76 74q0-6-6-6h-3v6z"
            fill={shade("#e09a1a", -0.1)}
          />
          <path
            d="M33 71h5v29h-5zM62 71h5v29h-5z"
            fill={shade("#e09a1a", -0.22)}
          />
        </>
      );
    case "jetpack":
      return (
        <>
          <path
            d="M21 76v-8a5.5 5.5 0 0111 0v8zM68 76v-8a5.5 5.5 0 0111 0v8z"
            fill="#eef3fb"
          />
          <path
            d="M21 68a5.5 5.5 0 0111 0zM68 68a5.5 5.5 0 0111 0z"
            fill="#e4633f"
          />
          <path d="M33 71h5v29h-5zM62 71h5v29h-5z" fill="#26323a" />
        </>
      );
    default:
      return null;
  }
}

/** What the character wears on the head or the face. */
export function Accessory({ kind }: { kind: string }) {
  switch (kind) {
    case "cap": {
      const color = RED;
      const cap = shade(color, -0.12);
      return (
        <>
          <path d="M22 30v-3Q22 9 41 9h18q19 0 19 18v3z" fill={cap} />
          <path d="M39 30V19q0-6 11-6t11 6v11z" fill="#f7f9fc" />
          <path
            d="M18 30q0-3 4-3h56q4 0 4 3v2q0 3-4 3H22q-4 0-4-3z"
            fill={shade(color, -0.35)}
          />
          <circle cx="50" cy="9" r="2.5" fill={shade(color, -0.35)} />
        </>
      );
    }
    case "headphones":
      return (
        <>
          <path
            d="M20 42V32Q20 7 50 7t30 25v10"
            fill="none"
            stroke={INK}
            strokeWidth="5"
          />
          <rect x="14" y="35" width="11" height="19" rx="5" fill={INK} />
          <rect x="75" y="35" width="11" height="19" rx="5" fill={INK} />
          <rect x="15" y="39" width="3.5" height="11" rx="1.7" fill="#008eff" />
          <rect
            x="81.5"
            y="39"
            width="3.5"
            height="11"
            rx="1.7"
            fill="#008eff"
          />
        </>
      );
    case "glasses":
      return (
        <g fill="#ffffff" fillOpacity="0.12" stroke={INK} strokeWidth="2.8">
          <rect x="30" y="36.5" width="16.5" height="13" rx="5.5" />
          <rect x="53.5" y="36.5" width="16.5" height="13" rx="5.5" />
          <path d="M46.5 41.5q3.5-2 7 0M30 41l-6-1M70 41l6-1" fill="none" />
        </g>
      );
    case "graduation_cap":
      return (
        <>
          <path d="M29 17h42v11q-21 6-42 0z" fill="#2b3350" />
          <path d="M50 3l39 13-39 13L11 16z" fill="#3a4468" />
          <path
            d="M50 16l27 4v13"
            fill="none"
            stroke="#ffc83d"
            strokeWidth="2.4"
          />
          <rect x="74" y="32" width="6" height="9" rx="1.5" fill="#ffc83d" />
        </>
      );
    default:
      return null;
  }
}
