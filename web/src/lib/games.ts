import { WordSearchIcon, Grid2048Icon, MeditationIcon, SudokuIcon, RunnerRobotIcon, type IconProps } from "../icons";

export type GameDef = {
  id: string;
  name: string;
  Icon: (props: IconProps) => JSX.Element;
  ready: boolean;
  route?: string; // only set when ready
};

// Game names are treated as fixed titles (like "Sudoku" or "2048") rather
// than translated UI strings, per the design brief.
export const GAMES: GameDef[] = [
  { id: "word-search", name: "Woordzoeker", Icon: WordSearchIcon, ready: true, route: "/games/word-search" },
  { id: "2048", name: "2048", Icon: Grid2048Icon, ready: true, route: "/games/2048" },
  { id: "meditation", name: "Meditatie", Icon: MeditationIcon, ready: false },
  { id: "sudoku", name: "Sudoku", Icon: SudokuIcon, ready: true, route: "/games/sudoku" },
  { id: "runner", name: "Issy the Runner", Icon: RunnerRobotIcon, ready: true, route: "/games/runner" },
];
