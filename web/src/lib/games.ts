import { WordSearchIcon, Grid2048Icon, MeditationIcon, SudokuIcon, RunnerRobotIcon, type IconProps } from "../icons";

export type GameDef = {
  id: string;
  name: string;
  Icon: (props: IconProps) => JSX.Element;
  ready: boolean;
};

// Game names are treated as fixed titles (like "Sudoku" or "2048") rather
// than translated UI strings, per the design brief.
export const GAMES: GameDef[] = [
  { id: "word-search", name: "Woordzoeker", Icon: WordSearchIcon, ready: false },
  { id: "2048", name: "2048", Icon: Grid2048Icon, ready: false },
  { id: "meditation", name: "Meditatie", Icon: MeditationIcon, ready: false },
  { id: "sudoku", name: "Sudoku", Icon: SudokuIcon, ready: false },
  { id: "runner", name: "Issy the Runner", Icon: RunnerRobotIcon, ready: true },
];
