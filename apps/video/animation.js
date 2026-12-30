// Builds the timeline from the page. HyperFrames and the studio's preview seek in it freely, so it
// has no timers, no real randomness and no callbacks.

const WIDTH = 1080;
const HEIGHT = 1920;

// Where the camera starts and ends: [scale, x]. The place moves half as much, which gives depth.
const cameras = {
  still: [[1.02, -8], [1.05, 8]],
  push_in: [[1, 0], [1.15, 0]],
  pull_out: [[1.17, 0], [1.01, 0]],
  pan_left: [[1.07, -75], [1.07, 75]],
  pan_right: [[1.07, 75], [1.07, -75]],
  shake: [[1.04, 0], [1.12, 0]],
};

// Keyframes that end in the figure's own place. Their durations are parts of `duration`.
const entrances = {
  none: null,
  pop: {
    duration: 0.46,
    from: { scaleX: 0.2, scaleY: 0.1 },
    keyframes: [
      { scaleX: 0.88, scaleY: 1.16, duration: 0.4, ease: "power2.out" },
      { scaleX: 1.07, scaleY: 0.94, duration: 0.3, ease: "sine.inOut" },
      { scaleX: 1, scaleY: 1, duration: 0.3, ease: "sine.inOut" },
    ],
  },
  slide_left: slide(-1),
  slide_right: slide(1),
  drop: {
    duration: 0.6,
    from: { y: -1300, scaleX: 0.86, scaleY: 1.18 },
    keyframes: [
      { y: 0, duration: 0.42, ease: "power2.in" },
      { scaleX: 1.16, scaleY: 0.82, duration: 0.13, ease: "power2.out" },
      { scaleX: 0.96, scaleY: 1.05, duration: 0.22, ease: "sine.inOut" },
      { scaleX: 1, scaleY: 1, duration: 0.23, ease: "sine.inOut" },
    ],
  },
  rise: {
    duration: 0.5,
    from: { y: 1000, scaleX: 0.92, scaleY: 1.1 },
    keyframes: [
      { y: -55, duration: 0.5, ease: "power3.out" },
      { y: 14, scaleX: 1.05, scaleY: 0.95, duration: 0.28, ease: "sine.inOut" },
      { y: 0, scaleX: 1, scaleY: 1, duration: 0.22, ease: "sine.inOut" },
    ],
  },
};

function slide(side) {
  return {
    duration: 0.52,
    from: { x: side * 850, rotation: side * -9, scaleX: 1.14, scaleY: 0.93 },
    keyframes: [
      { x: side * -45, rotation: side * 5, duration: 0.5, ease: "power3.out" },
      { x: side * 12, rotation: side * -2, scaleX: 0.97, scaleY: 1.03, duration: 0.28, ease: "sine.inOut" },
      { x: 0, rotation: 0, scaleX: 1, scaleY: 1, duration: 0.22, ease: "sine.inOut" },
    ],
  };
}

// What a figure repeats until the end of the shot. `beat` is about how long one repeat takes, and
// `height` is how far it goes up, so that we can keep its head below the headline.
const actions = {
  none: null,
  breathe: {
    beat: 1.5,
    keyframes: { scaleY: [1, 1.03, 1], scaleX: [1, 0.985, 1], rotation: [0, 1.2, 0], easeEach: "sine.inOut" },
  },
  bounce: {
    beat: 0.52,
    height: 80,
    keyframes: {
      y: [0, 0, -55, 0, 0],
      scaleY: [1, 0.94, 1.04, 1, 0.97, 1],
      scaleX: [1, 1.04, 0.97, 1, 1.02, 1],
      easeEach: "sine.inOut",
    },
  },
  jump: {
    beat: 0.85,
    height: 190,
    keyframes: {
      "0%": { y: 0, scaleX: 1, scaleY: 1 },
      "20%": { y: 0, scaleX: 1.07, scaleY: 0.91, ease: "sine.out" },
      "48%": { y: -130, scaleX: 0.97, scaleY: 1.04, ease: "power2.out" },
      "72%": { y: 0, scaleX: 0.98, scaleY: 1.02, ease: "power2.in" },
      "82%": { scaleX: 1.06, scaleY: 0.93, ease: "sine.out" },
      "100%": { scaleX: 1, scaleY: 1, ease: "sine.inOut" },
    },
  },
  shake: {
    beat: 1,
    keyframes: {
      x: [0, -16, 16, -15, 15, -13, 13, -10, 8, -5, 3, 0, 0, 0, 0],
      rotation: [0, -2, 2, -2, 2, -1.6, 1.6, -1.2, 1, -0.6, 0.4, 0, 0, 0, 0],
      scaleY: [1, 1.03, 1.03, 1, 0.985, 1],
      easeEach: "sine.inOut",
    },
  },
  sway: {
    beat: 1.3,
    keyframes: { rotation: [0, 5, 0, -5, 0], scaleY: [1, 0.98, 1, 0.98, 1], easeEach: "sine.inOut" },
  },
  float: {
    beat: 1.7,
    height: 70,
    keyframes: { y: [0, -60, 0], rotation: [0, 2.5, 0, -2.5, 0], easeEach: "sine.inOut" },
  },
  spin: {
    beat: 1.4,
    origin: "50% 50%",
    keyframes: {
      "0%": { rotation: 0, scale: 1 },
      "18%": { rotation: -22, scale: 0.94, ease: "sine.inOut" },
      "72%": { rotation: 375, scale: 1.05, ease: "power2.inOut" },
      "100%": { rotation: 360, scale: 1, ease: "sine.inOut" },
    },
  },
};

const RED = "#ff4d4d";
const YELLOW = "#ffd83d";
const COLORS = [YELLOW, RED, "#3dc2ff", "#6be36b", "#ff8ad4"];

// Around -50..50, with a dark outline from the template.
const shapes = {
  star: '<path d="M0-50 13-15 50 0 13 15 0 50-13 15-50 0-13-15Z"/>',
  heart: '<path d="M0 44C-70-4-42-52-12-40-4-37 0-28 0-24 0-28 4-37 12-40 42-52 70-4 0 44Z"/>',
  cloud: '<path d="M-28 30a21 21 0 0 1-6-41A25 25 0 0 1 8-28 21 21 0 0 1 36-2 17 17 0 0 1 31 30Z"/>',
  ribbon: '<path d="M-42 6C-28-34-10-24 0-4S28 26 42-14L42 12C28 48 8 38-2 18S-28 0-42 32Z"/>',
  card: '<rect x="-26" y="-38" width="52" height="76" rx="8"/>',
  ball: '<circle r="30"/>',
  "?": '<text y="36">?</text>',
  "!": '<text y="36">!</text>',
  Z: '<text y="36">Z</text>',
};

// Each draws its pieces around `box`, the main figure, from `start` to `end`.
const effects = {
  none() {},
  confetti({ add, back, start, end }) {
    const kinds = ["card", "ribbon", "star", "ball"];
    repeat(start, end, 1.7, (at) => {
      for (let i = 0; i < 18; i++) {
        const side = i % 2 ? 1 : -1;
        const x = WIDTH / 2 + side * (560 - 480 * chance(i));
        const top = 330 + 700 * chance(i + 40);
        const piece = add(kinds[i % 4], COLORS[i % 5], WIDTH / 2 + side * 560, 1500, 130 + 60 * chance(i + 80));
        if (i % 6) back.append(piece); // only a few fly in front of the faces
        const begin = at + 0.012 * i;
        timeline.set(piece, { autoAlpha: 1 }, begin);
        timeline.fromTo(piece, { x: 0 }, { x: x - WIDTH / 2 - side * 560, duration: 1.6, ease: "power2.out" }, begin);
        timeline.fromTo(piece, { y: 0 }, { y: top - 1500, duration: 0.55, ease: "power3.out" }, begin);
        timeline.to(piece, { y: 700, duration: 1.05, ease: "power1.in" }, begin + 0.55);
        timeline.fromTo(piece, { rotation: 0 }, { rotation: side * (300 + 400 * chance(i + 9)), duration: 1.6, ease: "none" }, begin);
        timeline.fromTo(piece, { scaleX: 1 }, { scaleX: -1, duration: 0.2, repeat: 7, yoyo: true, ease: "sine.inOut" }, begin);
        timeline.set(piece, { autoAlpha: 0 }, begin + 1.6);
      }
    });
  },
  sparks({ addBeside, start, end }) {
    const spots = [[-0.5, 0.08], [0.5, 0.2], [-0.55, 0.42], [0.54, 0.02], [0.52, 0.5], [-0.42, -0.04]];
    repeat(start, end, 0.95, (at) =>
      spots.forEach(([dx, dy], i) => {
        const piece = addBeside("star", i % 3 ? YELLOW : "white", dx, dy, 120 + 90 * chance(i));
        show(piece, at + i * 0.09, 0.45, { rotation: -40 }, { rotation: 50 });
      }),
    );
  },
  questions: marks("?", "#3dc2ff"),
  exclamations: marks("!", RED),
  sleep({ add, box, start, end }) {
    repeat(start, end, 0.5, (at, i) => {
      const piece = add("Z", "#bfe6ff", Math.min(830, box.x + box.width * 0.5 + 20), box.top + 50, 200);
      const side = i % 2 ? 1 : -1;
      timeline.set(piece, { autoAlpha: 1 }, at);
      timeline.fromTo(piece, { scale: 0.2, y: 0, x: 0 }, { scale: 1.15, y: -230, x: 150, duration: 1.4, ease: "sine.out" }, at);
      timeline.fromTo(piece, { rotation: -14 * side }, { rotation: 14 * side, duration: 0.7, repeat: 1, yoyo: true, ease: "sine.inOut" }, at);
      timeline.to(piece, { autoAlpha: 0, duration: 0.25 }, at + 1.15);
    });
  },
  steam({ add, box, start, end }) {
    repeat(start, end, 0.3, (at, i) => {
      const side = i % 2 ? 1 : -1;
      const piece = add("cloud", "white", box.x + side * box.width * 0.4, box.top + 150, 170 + 80 * chance(i));
      timeline.set(piece, { autoAlpha: 1 }, at);
      timeline.fromTo(
        piece,
        { scale: 0.2, x: 0, y: 0, rotation: 0 },
        { scale: 1.25, x: side * (110 + 70 * chance(i + 5)), y: -170, rotation: side * 25, duration: 0.85, ease: "power2.out" },
        at,
      );
      timeline.to(piece, { autoAlpha: 0, scale: 0.4, duration: 0.2 }, at + 0.65);
    });
  },
  hearts({ addBeside, start, end }) {
    repeat(start, end, 0.3, (at, i) => {
      const side = i % 2 ? 1 : -1;
      const piece = addBeside("heart", i % 3 ? RED : "#ff8ad4", side * (0.44 + 0.14 * chance(i)), 0.42, 130 + 90 * chance(i + 7));
      timeline.set(piece, { autoAlpha: 1 }, at);
      timeline.fromTo(piece, { scale: 0 }, { scale: 1, duration: 0.3, ease: "back.out(2.5)" }, at);
      timeline.fromTo(piece, { y: 0 }, { y: -420, duration: 1.2, ease: "sine.out" }, at);
      timeline.fromTo(piece, { x: -26 * side, rotation: -16 * side }, { x: 26 * side, rotation: 16 * side, duration: 0.4, repeat: 2, yoyo: true, ease: "sine.inOut" }, at);
      timeline.to(piece, { scale: 0, duration: 0.18, ease: "power2.in" }, at + 1.02);
    });
  },
  speed_lines({ behind, start, end }) {
    // Three drawings of the same lines, shown in turn, as in hand-drawn cartoons.
    const step = 0.08;
    [0, 1, 2].forEach((n) => {
      const lines = behind(n);
      for (let at = start + n * step; at < end; at += 3 * step) {
        timeline.set(lines, { autoAlpha: 1 }, at);
        timeline.set(lines, { autoAlpha: 0 }, at + step);
      }
    });
  },
};

function marks(sign, color) {
  const spots = [[-0.46, 0.1, -20], [0.46, 0.03, 16], [0.56, 0.3, 30]];
  return ({ addBeside, start, end }) =>
    repeat(start, end, 1.3, (at) =>
      spots.forEach(([dx, dy, tilt], i) => {
        const piece = addBeside(sign, i === 1 ? YELLOW : color, dx, dy, [250, 310, 210][i]);
        show(piece, at + i * 0.1, 0.95, { rotation: tilt - 25, y: 50 }, { rotation: tilt, y: 0 });
      }),
    );
}

const timeline = gsap.timeline({ paused: true });

/** Pops a piece up, wobbles it and takes it away. */
function show(piece, at, length, from, to) {
  timeline.set(piece, { autoAlpha: 1 }, at);
  timeline.fromTo(piece, { scale: 0, ...from }, { scale: 1, ...to, duration: length * 0.4, ease: "back.out(2.6)" }, at);
  timeline.to(piece, { rotation: "+=12", duration: length * 0.2, repeat: 1, yoyo: true, ease: "sine.inOut" }, at + length * 0.4);
  timeline.to(piece, { scale: 0, duration: length * 0.2, ease: "back.in(2)" }, at + length * 0.8);
}

function repeat(start, end, every, draw) {
  for (let i = 0; start + i * every < end - 0.15; i++) draw(start + i * every, i);
}

/** Always the same number from 0 to 1 for the same n. */
function chance(n) {
  const value = Math.sin((n + 1) * 127.1) * 43758.5453;
  return value - Math.floor(value);
}

function svg(html, size, x, y) {
  const holder = document.createElement("div");
  holder.innerHTML = `<svg class="piece" viewBox="-50 -50 100 100" style="visibility:hidden;width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px">${html}</svg>`;
  return holder.firstChild;
}

/** Makes the headline as large as fits in two lines. Returns its lower edge. */
function fitHeadline(headline) {
  if (!headline.textContent) return 0;
  const words = [...headline.children];
  for (let size = 176; size > 60; size -= 6) {
    headline.style.fontSize = `${size}px`;
    const fits = words.every((word) => word.offsetWidth < headline.clientWidth - 10);
    if (fits && headline.offsetHeight <= size * 2.1) break;
  }
  return headline.offsetTop + headline.offsetHeight;
}

/**
 * Frames the figures like a film: large ones are cut by the bottom edge at the waist, medium ones
 * at the knees, and small ones (or those too wide to reach the edge) stand on the floor.
 */
function placeFigures(figures, headlineEnd) {
  const count = figures.length;
  const boxes = figures.map((figure) => {
    const image = figure.querySelector("img");
    const ratio = image.naturalWidth / image.naturalHeight || 0.5;
    const { side, size, action } = figure.dataset;
    const top = Math.max(headlineEnd + 80, 240) + (actions[action]?.height ?? 0);
    const widest = { small: [520, 430, 330], medium: [800, 490, 400], large: [960, 540, 440] }[size][count - 1];
    let height = {
      small: 800,
      medium: (HEIGHT - top - 110) / 0.82,
      large: (HEIGHT - top) / 0.64,
    }[size];
    height = Math.min(height, widest / ratio);
    if (action === "spin") height = Math.min(height, 900, 900 / ratio);
    // Cut off less when that is enough to bring the head up to the top.
    // Never at the ankles, which looks like a mistake; a wide thing has none.
    const leastCut = ratio < 0.6 ? 0.14 : 0.05;
    const cut = Math.max(leastCut, Math.min(size === "large" ? 0.36 : 0.18, 1 - (HEIGHT - top) / height));
    const stands = size === "small" || action === "spin" || height * (1 - cut) < 880;
    const bottom = stands ? 1650 : HEIGHT + height * cut;
    return { figure, side, size, stands, height, width: height * ratio, top: bottom - height };
  });

  if (count === 1) {
    const space = Math.max(50, Math.min(160, (WIDTH - 60 - boxes[0].width) / 2));
    boxes[0].x = WIDTH / 2 + { left: -space, center: 0, right: space }[boxes[0].side];
  } else {
    // Side by side with equal gaps, from left to right.
    const order = ["left", "center", "right"];
    const row = [...boxes].sort((a, b) => order.indexOf(a.side) - order.indexOf(b.side));
    const total = row.reduce((sum, box) => sum + box.width, 0);
    const gap = Math.min(110, (WIDTH - 90 - total) / (count - 1));
    let left = (WIDTH - total - gap * (count - 1)) / 2;
    for (const box of row) {
      box.x = left + box.width / 2;
      left += box.width + gap;
    }
  }
  for (const box of boxes) {
    Object.assign(box.figure.style, {
      left: `${box.x - box.width / 2}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
      zIndex: { large: 1, medium: 2, small: 3 }[box.size],
    });
  }
  return boxes;
}

function animateFigure(box, start, end, isFirstShot) {
  const { figure } = box;
  const body = figure.querySelector(".body");
  const entrance = isFirstShot ? null : entrances[figure.dataset.entrance];
  const action = actions[figure.dataset.action];
  const at = Number(figure.dataset.startAt);
  // Squash and stretch start from the floor or, when the feet are not in the picture, from its edge.
  const origin = `50% ${Math.min(100, ((HEIGHT - box.top) / box.height) * 100)}%`;
  gsap.set(figure, { transformOrigin: origin });

  let shadow;
  if (box.stands && figure.dataset.action !== "spin") {
    shadow = document.createElement("div");
    shadow.className = "shadow";
    figure.prepend(shadow);
  }

  let ready = isFirstShot ? start : at;
  if (entrance) {
    gsap.set(figure, { autoAlpha: 0, ...entrance.from });
    timeline.set(figure, { autoAlpha: 1 }, at);
    const keyframes = entrance.keyframes.map((frame) => ({ ...frame, duration: frame.duration * entrance.duration }));
    timeline.to(figure, { keyframes }, at);
    ready += entrance.duration * 0.85;
  }
  if (!action || ready >= end) return;
  const repeats = Math.max(1, Math.round((end - ready) / action.beat));
  const loop = { duration: (end - ready) / repeats, repeat: repeats - 1, ease: "none" };
  gsap.set(body, { transformOrigin: action.origin ?? origin });
  timeline.to(body, { keyframes: action.keyframes, ...loop }, ready);
  if (shadow && action.height) {
    timeline.to(shadow, { keyframes: { scaleX: [1, 1, 0.72, 1, 1], opacity: [1, 1, 0.6, 1, 1] }, ...loop }, ready);
  }
}

function animateCamera(shot, start, end) {
  const { camera } = shot.dataset;
  const [from, to] = cameras[camera];
  const ease = camera === "shake" ? "power3.out" : "sine.inOut";
  const depths = [0.5, 0.75, 1, 1.25]; // place, effects behind, figures, effects in front
  shot.querySelectorAll(".layer").forEach((layer, i) => {
    const pose = ([scale, x]) => ({ scale: 1 + (scale - 1) * depths[i], x: x * depths[i] });
    gsap.set(layer, { transformOrigin: "50% 36%" });
    timeline.fromTo(layer, pose(from), { ...pose(to), duration: end - start, ease }, start);
  });
  if (camera !== "shake") return;
  // A strong jolt at first, then a nervous hand.
  const steps = Math.ceil((end - start) / 0.05);
  const keyframes = Array.from({ length: steps }, (_, n) => {
    const power = 7 + 34 * Math.exp(-n / 5);
    return {
      x: power * (2 * chance(n) - 1),
      y: power * (2 * chance(n + 300) - 1),
      rotation: power * 0.05 * (2 * chance(n + 600) - 1),
      duration: (end - start) / steps,
      ease: "sine.inOut",
    };
  });
  timeline.to(shot.querySelector(".world"), { keyframes }, start);
}

function animateCut(shot, previous, start) {
  const world = shot.querySelector(".world");
  const kind = shot.dataset.cut;
  if (kind === "whip") {
    const side = shot.dataset.camera === "pan_left" ? -1 : 1;
    timeline.fromTo(shot, { x: side * WIDTH }, { x: 0, duration: 0.26, ease: "power3.out" }, start);
    timeline.set(previous, { visibility: "visible" }, start);
    timeline.fromTo(previous, { x: 0 }, { x: -side * WIDTH, duration: 0.26, ease: "power3.out" }, start);
    timeline.set(previous, { visibility: "hidden" }, start + 0.26);
    timeline.set([shot, previous], { filter: "url(#whip)" }, start);
    timeline.set([shot, previous], { filter: "none" }, start + 0.13);
  }
  if (kind === "zoom") {
    timeline.to(previous.querySelector(".world"), { scale: 1.45, duration: 0.14, ease: "power2.in" }, start - 0.14);
    timeline.fromTo(world, { scale: 1.5 }, { scale: 1, duration: 0.34, ease: "power3.out" }, start);
  }
  if (kind === "flash") {
    timeline.fromTo(shot.querySelector(".flash"), { opacity: 0.9 }, { opacity: 0, duration: 0.24, ease: "power2.out" }, start);
    timeline.fromTo(world, { scale: 1.16 }, { scale: 1, duration: 0.3, ease: "power3.out" }, start);
  }
}

function animateHeadline(shot, start, end, isFirstShot) {
  const headline = shot.querySelector("h1");
  const tilt = isFirstShot || Number(shot.id.slice(4)) % 2 ? -2.5 : 2;
  timeline.fromTo(headline, { rotation: tilt, scale: 1 }, { rotation: -tilt * 0.4, scale: 1.05, duration: end - start, ease: "none" }, start);
  [...headline.children].forEach((word, i) => {
    const at = start + 0.06 + i * 0.11;
    if (isFirstShot) {
      timeline.to(word, { scale: 1.16, y: -14, duration: 0.14, repeat: 1, yoyo: true, ease: "sine.inOut" }, at);
    } else {
      timeline.fromTo(
        word,
        { scale: 0, y: 70, rotation: i % 2 ? 14 : -14 },
        { scale: 1, y: 0, rotation: 0, duration: 0.34, ease: "back.out(2.6)" },
        at,
      );
    }
  });
}

function animateEffect(shot, box, index, start, end) {
  const world = shot.querySelector(".world");
  const [back, front] = [0, 1].map(() => {
    const layer = document.createElement("div");
    layer.className = "layer";
    return layer;
  });
  world.querySelector(".cast").before(back);
  world.append(front);
  const tools = {
    box,
    back,
    start: start + (index ? 0.3 : 0),
    end,
    /** Beside the main figure, at parts of its width and height from the middle of its top. */
    addBeside(shape, color, dx, dy, size) {
      const scale = Math.min(1, Math.max(0.6, box.width / 650));
      const margin = 100 + size * scale * 0.3; // tall phones crop the sides
      const x = (part) => box.x + part * (box.width + 60);
      const fits = (part) => x(part) > margin - 70 && x(part) < WIDTH - margin + 70;
      // Without room on one side, it goes to the other, a bit lower. This keeps faces clear.
      const [part, lower] = fits(dx) || !fits(-dx) ? [dx, 0] : [-dx, 0.36];
      const inside = Math.min(WIDTH - margin, Math.max(margin, x(part)));
      return tools.add(shape, color, inside, box.top + (dy + lower) * box.height, size * scale);
    },
    add(shape, color, x, y, size) {
      const piece = svg(shapes[shape], size, x, y);
      piece.style.fill = color;
      front.append(piece);
      return piece;
    },
    behind(n) {
      const wedges = Array.from({ length: 26 }, (_, i) => {
        const angle = ((i + 0.8 * chance(i + n * 50)) / 26) * 2 * Math.PI;
        const width = 0.018 + 0.03 * chance(i + n * 70);
        const inner = 34 + 12 * chance(i + n * 90);
        const point = (a, r) => `${(Math.cos(a) * r * 0.8).toFixed(1)} ${(Math.sin(a) * r * 1.25).toFixed(1)}`;
        return `M${point(angle, inner)}L${point(angle - width, 130)} ${point(angle + width, 130)}Z`;
      });
      const lines = svg(`<path d="${wedges.join("")}"/>`, 1080, WIDTH / 2, 880);
      Object.assign(lines.style, { fill: "white", stroke: "none" });
      back.append(lines);
      return lines;
    },
  };
  effects[shot.dataset.effect](tools);
}

async function build() {
  await Promise.all([
    document.fonts.load("900 100px Rubik", "Aя"),
    ...[...document.images].map((image) => image.decode().catch(() => {})),
  ]);
  const shots = [...document.querySelectorAll(".shot")];
  shots.forEach((shot, index) => {
    const start = Number(shot.dataset.from);
    const end = Number(shot.dataset.to);
    // GSAP does not run a set at second 0 until it moves on, so the first shot is simply visible.
    if (index) timeline.set(shot, { visibility: "visible" }, start);
    else shot.style.visibility = "visible";
    // The last shot stays, so that a pause at the very end is not black.
    if (index < shots.length - 1) timeline.set(shot, { visibility: "hidden" }, end);

    const boxes = placeFigures([...shot.querySelectorAll(".figure")], fitHeadline(shot.querySelector("h1")));
    const main = boxes[0] ?? { x: WIDTH / 2, top: 700, width: 500, height: 900 };
    // The same place looks different from shot to shot: closer behind large figures, and moved.
    const zoom = { large: 1.3, medium: 1.12, small: 1 }[main.size] ?? 1;
    gsap.set(shot.querySelector(".place"), {
      scale: zoom,
      x: (index % 2 ? 1 : -1) * (zoom - 1) * 420,
      filter: `blur(${{ large: 9, medium: 5, small: 2 }[main.size] ?? 0}px)`,
    });

    boxes.forEach((box) => animateFigure(box, start, end, index === 0));
    animateEffect(shot, main, index, start, end);
    animateCamera(shot, start, end);
    if (index) animateCut(shot, shots[index - 1], start);
    animateHeadline(shot, start, end, index === 0);
  });
  window.__timelines = { main: timeline };
}

window.built = build();
