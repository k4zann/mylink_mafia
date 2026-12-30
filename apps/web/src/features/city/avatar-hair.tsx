import type { Person } from "./api";
import { shade } from "./avatar-colors";

type Hair = Person["appearance"]["hair"];

const CURLS = [
  [27, 25, 8],
  [36, 16, 9],
  [49, 12, 10],
  [63, 15, 9],
  [73, 24, 8],
  [23, 35, 6.5],
  [77, 34, 6.5],
  [23, 45, 5.5],
  [77, 44, 5.5],
] as const;

/** The part behind the head. */
export function HairBack({ hair, color }: { hair: Hair; color: string }) {
  if (hair === "long" || hair === "scarf")
    return (
      <rect
        x="20"
        y="14"
        width="60"
        height="66"
        rx="13"
        fill={shade(color, -0.22)}
      />
    );
  if (hair === "bun")
    return (
      <>
        <circle cx="50" cy="9.5" r="9.5" fill={shade(color, -0.12)} />
        <path
          d="M43 13.5q7 4 14 0"
          fill="none"
          stroke={shade(color, -0.4)}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </>
    );
  if (hair === "curly")
    return (
      <g fill={shade(color, -0.18)}>
        {CURLS.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
    );
  return null;
}

/** The part over the forehead. */
export function HairFront({ hair, color }: { hair: Hair; color: string }) {
  const light = shade(color, 0.12);
  switch (hair) {
    case "bald":
      return (
        <g fill={color}>
          <rect x="22.5" y="37" width="4.5" height="11" rx="2.2" />
          <rect x="73" y="37" width="4.5" height="11" rx="2.2" />
        </g>
      );
    case "short":
      return (
        <>
          <path
            d="M22.5 39V27q0-15 15-15h25q15 0 15 15v12h-5.5v-6q0-3-3-3H45q-8 0-14-4-2 2-2.5 5v8z"
            fill={color}
          />
          <path
            d="M34 17.5h22"
            stroke={light}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      );
    case "side":
      return (
        <>
          <path
            d="M22.5 39V27q0-15 15-15h25q15 0 15 15v12h-5.5v-5q-4 1-9-1-16 2-26-9-3 5-3 10v7z"
            fill={color}
          />
          <path
            d="M36 18q10-3 22 1"
            fill="none"
            stroke={light}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      );
    case "scarf":
      return (
        <>
          <path
            d="M20 62V28q0-16 16-16h28q16 0 16 16v34q0 12-12 14H32q-12-2-12-14zm8-28v20q0 11 11 11h22q11 0 11-11V34q0-4-4-4H32q-4 0-4 4z"
            fill={color}
            fillRule="evenodd"
          />
          <path
            d="M34 17.5h22"
            stroke={light}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      );
    case "long":
      return (
        <>
          <path
            d="M20 66V28q0-16 16-16h28q16 0 16 16v38q-4 4-8 0V34q0-3-3-3H31q-3 0-3 3v32q-4 4-8 0z"
            fill={color}
          />
          <path
            d="M34 17.5h22"
            stroke={light}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      );
    case "bun":
      return (
        <>
          <path
            d="M23 40V28q0-14 15-14h24q15 0 15 14v12q-5-1-5.5-7Q59 31 50 23q-9 8-21.5 10-.5 6-5.5 7z"
            fill={color}
          />
          <path
            d="M36 18.5h9"
            stroke={light}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      );
    case "curly":
      return (
        <g fill={color}>
          <path d="M26 30q0-15 14-15h20q14 0 14 15z" />
          {[31, 40, 50, 60, 69].map((x, index) => (
            <circle key={x} cx={x} cy={index % 2 ? 29 : 27} r="6" />
          ))}
          <circle cx="43" cy="17" r="3" fill={light} />
          <circle cx="56" cy="19" r="2.5" fill={light} />
        </g>
      );
  }
}
