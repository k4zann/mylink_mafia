import type { Figure, Shot } from "./story";

export const CAMERAS: Record<Shot["camera"], string> = {
  still: "Неподвижно",
  push_in: "Наезд",
  pull_out: "Отъезд",
  pan_left: "Влево",
  pan_right: "Вправо",
  shake: "Тряска",
};

export const EFFECTS: Record<Shot["effect"], string> = {
  none: "Нет",
  confetti: "Конфетти",
  sparks: "Искры",
  questions: "Вопросы",
  exclamations: "Восклицания",
  sleep: "Сон",
  steam: "Пар",
  hearts: "Сердечки",
  speed_lines: "Скорость",
};

export const SIDES: Record<Figure["side"], string> = {
  left: "Слева",
  center: "В центре",
  right: "Справа",
};

export const SIZES: Record<Figure["size"], string> = {
  small: "Мелко",
  medium: "Средне",
  large: "Крупно",
};

export const ENTRANCES: Record<Figure["entrance"], string> = {
  none: "Сразу в кадре",
  pop: "Выскакивает",
  slide_left: "Слева",
  slide_right: "Справа",
  drop: "Падает сверху",
  rise: "Снизу",
};

export const ACTIONS: Record<Figure["action"], string> = {
  none: "Стоит",
  breathe: "Дышит",
  bounce: "Пружинит",
  jump: "Прыгает",
  shake: "Дрожит",
  sway: "Качается",
  float: "Парит",
  spin: "Крутится",
};
