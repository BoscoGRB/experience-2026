import { WordSearchIcon, Grid2048Icon, MeditationIcon, SudokuIcon, RunnerRobotIcon, type IconProps } from "../icons";
import { t, type Language } from "../i18n";

export type GameDef = {
  id: string;
  // Fallback for names that are genuinely fixed/language-invariant (loan
  // words like "Sudoku", numbers like "2048", or the branded "Issy the
  // Runner"). When `nameKey` is set, that's used instead — for names that
  // are actual translatable words (e.g. "word search"), not fixed titles.
  name: string;
  nameKey?: string;
  Icon: (props: IconProps) => JSX.Element;
  ready: boolean;
  route?: string; // only set when ready
};

export const GAMES: GameDef[] = [
  {
    id: "word-search",
    name: "Word Search",
    nameKey: "gameNameWordSearch",
    Icon: WordSearchIcon,
    ready: true,
    route: "/games/word-search",
  },
  { id: "2048", name: "2048", Icon: Grid2048Icon, ready: true, route: "/games/2048" },
  {
    id: "meditation",
    name: "Meditation",
    nameKey: "gameNameMeditation",
    Icon: MeditationIcon,
    ready: true,
    route: "/games/meditation",
  },
  { id: "sudoku", name: "Sudoku", Icon: SudokuIcon, ready: true, route: "/games/sudoku" },
  { id: "runner", name: "Issy the Runner", Icon: RunnerRobotIcon, ready: true, route: "/games/runner" },
];

export function gameName(game: GameDef, lang: Language): string {
  return game.nameKey ? t(lang, game.nameKey) : game.name;
}
