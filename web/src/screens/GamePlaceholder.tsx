import { Link, useParams } from "react-router-dom";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { GAMES } from "../lib/games";

export default function GamePlaceholder() {
  const { gameId } = useParams<{ gameId: string }>();
  const lang = useLang();
  const game = GAMES.find((g) => g.id === gameId);

  return (
    <main>
      {game && <game.Icon size={40} />}
      <h1>{game?.name ?? t(lang, "navGames")}</h1>
      <p>{t(lang, "gameComingSoon")}</p>
      <Link to="/games">← {t(lang, "gameBackToGames")}</Link>
    </main>
  );
}
