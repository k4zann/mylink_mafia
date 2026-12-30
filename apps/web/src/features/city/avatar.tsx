import { cn } from "@/lib/utils";
import type { Person } from "./api";
import { Accessory, BodyAccessory } from "./avatar-accessory";
import { shade } from "./avatar-colors";
import { HairBack, HairFront } from "./avatar-hair";
import { Outfit } from "./avatar-outfit";

const INK = "#1d2333";

/** A flat portrait of the character, for lists. The 3D character is `CharacterStage`. */
export function Avatar({
  person: { appearance, look },
  className,
  background = true,
}: {
  person: Pick<Person, "name" | "appearance" | "look">;
  className?: string;
  /** False leaves out the pale blue square. */
  background?: boolean;
}) {
  const { hair, skin, face } = appearance;
  // A headscarf is drawn like hair, in its own colour.
  const hairColor =
    hair === "scarf" ? appearance.scarf_color : appearance.hair_color;
  const wears = (kind: string) => look.accessories.includes(kind);
  const skinShade = shade(skin, -0.12);

  return (
    <svg
      viewBox="0 0 100 100"
      className={cn("block shrink-0 overflow-hidden", className)}
      aria-hidden="true"
    >
      {background && (
        <>
          <rect width="100" height="100" fill="#d3e2fa" />
          <circle cx="50" cy="46" r="44" fill="#e1ecfd" />
        </>
      )}
      {!(hair === "bun" && wears("cap")) && (
        <HairBack hair={hair} color={hairColor} />
      )}
      <rect x="42" y="56" width="16" height="18" rx="5" fill={skinShade} />
      <Outfit outfit={look.outfit} color={look.color} skin={skin} />
      {look.accessories.map((kind) => (
        <BodyAccessory key={kind} kind={kind} />
      ))}
      {hair !== "long" && hair !== "scarf" && (
        <g fill={skinShade}>
          <rect x="20" y="39" width="8" height="11" rx="4" />
          <rect x="72" y="39" width="8" height="11" rx="4" />
        </g>
      )}
      <rect x="24" y="16" width="52" height="49" rx="15" fill={skin} />
      <path
        d="M26 56q3 9 13 9h22q10 0 13-9-4 5-13 5H39q-9 0-13-5z"
        fill={skinShade}
        opacity="0.7"
      />
      <HairFront hair={hair} color={hairColor} />
      {[38.5, 61.5].map((x) =>
        face === "laugh" || (face === "wink" && x > 50) ? (
          <path
            key={x}
            d={`M${x - 3.6} 44q3.6-4.6 7.2 0`}
            fill="none"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ) : (
          <g key={x}>
            <circle cx={x} cy="43" r="3.4" fill={INK} />
            <circle cx={x + 1.2} cy="41.8" r="1" fill="#ffffff" />
          </g>
        ),
      )}
      <g fill="#ef6f61" opacity="0.4">
        <ellipse cx="32.5" cy="51" rx="4" ry="2.6" />
        <ellipse cx="67.5" cy="51" rx="4" ry="2.6" />
      </g>
      {face === "laugh" ? (
        <path d="M43.5 50h13q-1 7.5-6.5 7.5T43.5 50z" fill="#8a3a34" />
      ) : (
        <path
          d={face === "calm" ? "M45 53h10" : "M44 50.5q6 6.5 12 0"}
          fill="none"
          stroke="#a63d2f"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
      {look.accessories.map((kind) => (
        <Accessory key={kind} kind={kind} />
      ))}
    </svg>
  );
}
