import { Link, useParams } from "react-router-dom";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { GAMES, gameName } from "../lib/games";
import ScreenHeader from "../components/ScreenHeader";

export default function GamePlaceholder() {
  const { gameId } = useParams<{ gameId: string }>();
  const lang = useLang();
  const game = GAMES.find((g) => g.id === gameId);

  return (
    <ScreenHeader title={game ? gameName(game, lang) : t(lang, "navGames")}>
      {game && <game.Icon size={40} />}
      <p>{t(lang, "gameComingSoon")}</p>
      <Link to="/games">← {t(lang, "gameBackToGames")}</Link>
    </ScreenHeader>
  );
}
