import { springy } from "./parts/use-rise";

/** The first seconds of somebody new in the city, and of somebody with a new team. */

/** The camera first has to get there. */
export const WAIT = 0.9;
const GROWING = 0.7;
export const DEBUT_LENGTH = 2.3;

/** How large a newcomer is, a little over 1 for a moment. */
export const debutSize = (age: number) =>
  springy(Math.min(1, Math.max(0, (age - WAIT) / GROWING)));

/** How far the ring and the sparkles around a newcomer are, from 0 to 1. */
export const debutGlow = (age: number) =>
  Math.min(1, Math.max(0, (age - WAIT) / (DEBUT_LENGTH - WAIT)));
