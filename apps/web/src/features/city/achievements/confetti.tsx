const COLORS = ["#008eff", "#ffc83d", "#ee7a62", "#4caa74", "#8b73d1"];

// Fixed instead of random, so that every award looks the same and well spread.
const PIECES = Array.from({ length: 20 }, (_, index) => {
  const angle = (index / 20) * 2 * Math.PI;
  const distance = 88 + (index % 4) * 17;
  return {
    id: index,
    x: `${Math.round(Math.cos(angle) * distance * 1.25)}px`,
    y: `${Math.round(Math.sin(angle) * distance * 0.75)}px`,
    turn: `${(index % 2 ? 1 : -1) * (120 + index * 17)}deg`,
    color: COLORS[index % COLORS.length],
    round: index % 3 === 0,
  };
});

/** One burst from behind the icon, when it appears. */
export function Confetti() {
  return (
    <div
      className="pointer-events-none absolute inset-0 motion-reduce:hidden"
      aria-hidden
    >
      {PIECES.map(({ id, x, y, turn, color, round }) => (
        <span
          key={id}
          className="absolute top-1/2 left-1/2 h-2.5 w-1.5 translate-x-(--x) translate-y-(--y) rotate-(--turn) rounded-[2px] opacity-0 transition-[translate,rotate,opacity] delay-[0ms,0ms,600ms] duration-[1200ms,1200ms,900ms] ease-[cubic-bezier(0.1,0.8,0.3,1)] data-round:size-2 data-round:rounded-full starting:translate-0 starting:rotate-0 starting:opacity-100"
          data-round={round || undefined}
          style={
            {
              "--x": x,
              "--y": y,
              "--turn": turn,
              backgroundColor: color,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
