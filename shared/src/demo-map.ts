import { parseMapText, type LoadedMap } from "./map-parser.js";

/**
 * Arena de demostración para la vista Rules (17x12).
 * Usa el mismo formato de símbolos y parser que `backend/maps/map1..3.txt`.
 */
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

export const demoMap: LoadedMap = parseMapText("demo", DEMO_MAP_TEXT);
