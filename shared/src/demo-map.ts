/**
 * Built-in 17x12 demo arena parsed with the shared plain-text map format.
 * Used by: frontend Rules page playable demo (`GameEngine` demo mode).
 */

import { parseMapText, type LoadedMap } from "./map-parser.js";

/** Plain-text layout of the Rules demo arena (`.` floor, `#` border, `X` solid, `O` destructible, `1..4` spawns). */
export const DEMO_MAP_TEXT = [
  "#################",
  "#1.............2#",
  "#..X.O.X.O...X.O#",
  "#.........O....X#",
  "#.X..O..OXO..O.O#",
  "#...O...O.......#",
  "#.O.X.O..X.X..O.#",
  "#.O.X.O..X......#",
  "#...O.....XO...O#",
  "#.X...O....X.O.4#",
  "#3X...O....X...X#",
  "#################",
].join("\n");

/** Pre-parsed `LoadedMap` instance for the Rules demo arena. */
export const demoMap: LoadedMap = parseMapText("demo", DEMO_MAP_TEXT);
