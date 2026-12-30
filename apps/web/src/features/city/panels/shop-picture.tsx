import type { ReactNode } from "react";

const PICTURES: Record<string, ReactNode> = {
  coffee_machine: (
    <>
      <path d="M13 12h22v26H13z" fill="#e4572e" />
      <path d="M13 12h22v7H13z" fill="#c8431d" />
      <path d="M18 23h12v11H18z" fill="#1c2434" />
      <path d="M22 28h5v5h-5z" fill="#fff" />
      <circle cx="18" cy="15.5" r="1.5" fill="#fff" />
    </>
  ),
  bike_rack: (
    <>
      <g fill="none" stroke="#1c2434" strokeWidth="2">
        <circle cx="14" cy="30" r="6" />
        <circle cx="34" cy="30" r="6" />
      </g>
      <path
        d="m14 30 6-11h11l3 11M20 19l5 11h-11M25 30l6-11"
        fill="none"
        stroke="#008eff"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M17 18h6M30 19l-1-4h4"
        stroke="#e4572e"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
    </>
  ),
  garlands: (
    <>
      <path
        d="M7 16c9 10 25 10 34 0"
        fill="none"
        stroke="#8093b0"
        strokeWidth="1.5"
      />
      <circle cx="11" cy="22" r="3.5" fill="#e4572e" />
      <circle cx="19" cy="26" r="3.5" fill="#f5b52e" />
      <circle cx="28" cy="26" r="3.5" fill="#1fa15a" />
      <circle cx="37" cy="22" r="3.5" fill="#008eff" />
    </>
  ),
  arcade: (
    <>
      <path d="M15 9h18v30H15z" fill="#f08a24" />
      <path d="M18 13h12v10H18z" fill="#1c2434" />
      <path d="m21 20 3-4 3 4z" fill="#5fd0e8" />
      <path d="M13 26h22v4H13z" fill="#c96a10" />
      <circle cx="20" cy="26" r="2" fill="#e5432d" />
      <circle cx="28" cy="26" r="1.5" fill="#fff" />
    </>
  ),
  aquarium: (
    <>
      <path d="M9 15h30v18H9z" fill="#7fd6ea" />
      <path d="M9 15h30v4H9z" fill="#1c2434" />
      <path d="M9 30h30v3H9z" fill="#ecd9a5" />
      <path d="M11 33h26v5H11z" fill="#8093b0" />
      <path d="m18 25 5-3 4 3-4 3zM16 23v4l3-2z" fill="#f08a24" />
      <path
        d="M33 30c-2-3 2-4 0-7"
        stroke="#1fa15a"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </>
  ),
  tennis_table: (
    <>
      <path d="m7 24 14-8h20L27 24z" fill="#2f7fe0" />
      <path d="m14 20 20 0" stroke="#fff" strokeWidth="1.5" />
      <path d="M7 24h20v2.5H7zM27 24l14-8v2.5l-14 8z" fill="#1d5cab" />
      <path
        d="M10 26v9M25 26v9M38 20v8"
        stroke="#1c2434"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="33" cy="11" r="2" fill="#f08a24" />
    </>
  ),
  neon_sign: (
    <>
      <path d="M8 14h32v20H8z" fill="#1c2434" />
      <g fill="none" strokeWidth="2.5">
        <circle cx="20" cy="24" r="5.5" stroke="#38a9ff" />
        <circle cx="28" cy="24" r="5.5" stroke="#ffb52e" />
      </g>
    </>
  ),
  garden: (
    <>
      <path d="M8 34h32v4H8z" fill="#d8c79c" />
      <path d="m18 10 8 24H10z" fill="#2ea866" />
      <circle cx="31" cy="25" r="7" fill="#5cc58a" />
      <path d="M30 31h2v4h-2z" fill="#8a6a45" />
      <circle cx="14" cy="35" r="2" fill="#e4572e" />
      <circle cx="25" cy="35.5" r="2" fill="#f5b52e" />
      <circle cx="36" cy="35" r="2" fill="#e77aa8" />
    </>
  ),
};

/** A small drawing of a shop item. The name is always written next to it. */
export function ShopPicture({ item }: { item: string }) {
  return (
    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-muted">
      <svg viewBox="0 0 48 48" className="size-11" aria-hidden="true">
        {PICTURES[item]}
      </svg>
    </span>
  );
}
