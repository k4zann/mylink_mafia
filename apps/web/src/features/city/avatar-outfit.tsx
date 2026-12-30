import { shade } from "./avatar-colors";

const TORSO = "M30 100V79q0-9 9-9h22q9 0 9 9v21z";
export const TIE = "M47 72h6l-1.5 5 3 14-4.5 6-4.5-6 3-14z";
const WHITE = "#f7f9fc";
const NAVY = "#25304a";
const GOLD = "#e2a92c";

const RED = "#c94a53";
const HERO = { cloth: "#e2a21b", cape: "#c2413a", trim: "#fff3d0" };

type OutfitProps = { outfit: string; color: string; skin: string };

/** Everything below the neck. A suit, a vest and a hero's costume have their own colours. */
export function Outfit({ outfit, color: top, skin }: OutfitProps) {
  const color = { hero: HERO.cloth, vest: "#0a6fc2" }[outfit] ?? top;
  const dark = shade(color, -0.18);
  switch (outfit) {
    case "hoodie":
      return (
        <>
          <Arms color={dark} />
          <path d={TORSO} fill={color} />
          <path
            d="M31 74q3-12 19-12t19 12q-3 9-19 9t-19-9z"
            fill={shade(color, -0.3)}
          />
          <path d="M41 69q9 10 18 0l-1-5H42z" fill={shade(skin, -0.12)} />
          <path
            d="M44.5 80v9M55.5 80v7"
            stroke={WHITE}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M37 100l3-7h20l3 7z" fill={dark} />
        </>
      );
    case "dress":
      return (
        <>
          <Arms color={skin} />
          <path d="M31 100V76q0-6 6-6h26q6 0 6 6v24z" fill={skin} />
          <path d="M34 69h7q1 10 9 10t9-10h7l1 18 6 13H27l6-13z" fill={color} />
          <path d="M32.5 88h35l1.5 5H31z" fill={shade(color, -0.35)} />
          <circle cx="50" cy="90.5" r="2.2" fill={WHITE} />
          <path
            d="M42 69q8 9 16 0"
            fill="none"
            stroke={WHITE}
            strokeWidth="2"
            strokeDasharray="0.1 3"
            strokeLinecap="round"
          />
        </>
      );
    case "suit":
      return (
        <Suit cloth={NAVY} lapels={shade(NAVY, 0.18)}>
          <path d={TIE} fill={RED} />
        </Suit>
      );
    case "gold_jacket":
      return (
        <Suit cloth={GOLD} lapels="#c98a14">
          <path d="M50 74.5l-7-3.5v8zM50 74.5l7-3.5v8z" fill={NAVY} />
          <circle cx="50" cy="75" r="1.8" fill={shade(NAVY, 0.2)} />
          <path
            d="M37.5 82l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z"
            fill={WHITE}
          />
        </Suit>
      );
    case "vest":
      return (
        <>
          <Arms color="#e3e9f2" />
          <path d={TORSO} fill={WHITE} />
          <path
            d="M32 100V77q0-7 7-7h4l3 30zM68 100V77q0-7-7-7h-4l-3 30z"
            fill={color}
          />
          <path
            d="M32 82h12M32 91h13M68 82H56M68 91H55"
            stroke={shade(color, -0.28)}
            strokeWidth="1.8"
          />
          <path
            d="M42 70l8 6 8-6"
            fill="none"
            stroke="#cbd5e4"
            strokeWidth="2"
          />
        </>
      );
    case "hero": {
      const { cape } = HERO;
      return (
        <>
          <path d="M12 100q3-27 21-33h34q18 6 21 33z" fill={cape} />
          <Arms color={dark} />
          <path d={TORSO} fill={color} />
          <path
            d="M33 71q17 10 34 0l-2-4H35z"
            fill={cape}
            stroke={shade(cape, -0.2)}
            strokeWidth="1"
          />
          <path d="M39 81h22l-3 9-8 8-8-8z" fill={HERO.trim} />
          <path
            d="M50 82.5l1.7 3.5 3.8.5-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.5z"
            fill={cape}
          />
        </>
      );
    }
    default:
      return (
        <>
          <Arms color={skin} />
          <path
            d="M20 88V80q0-8 8-8h6v16zM80 88V80q0-8-8-8h-6v16z"
            fill={dark}
          />
          <path d={TORSO} fill={color} />
          <path
            d="M41 70q9 8 18 0"
            fill="none"
            stroke={dark}
            strokeWidth="2.6"
          />
        </>
      );
  }
}

/** A jacket over a white shirt. The children are its tie and pins. */
function Suit({
  cloth,
  lapels,
  children,
}: {
  cloth: string;
  lapels: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Arms color={shade(cloth, -0.25)} />
      <path d={TORSO} fill={cloth} />
      <path d="M39.5 70h21L50 96z" fill={WHITE} />
      <path
        d="M39 69l-5 8 5 3-2 3 13 16-8-28zM61 69l5 8-5 3 2 3-13 16 8-28z"
        fill={lapels}
      />
      {children}
    </>
  );
}

function Arms({ color }: { color: string }) {
  return (
    <path d="M20 100V80q0-8 8-8h4v28zM80 100V80q0-8-8-8h-4v28z" fill={color} />
  );
}
