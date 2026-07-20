import { NavLink } from "react-router-dom";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { HouseIcon, CalendarIcon, RobotIcon, GamepadIcon, type IconProps } from "../icons";
import styles from "./BottomNav.module.css";

const TABS: Array<{ to: string; key: string; Icon: (props: IconProps) => JSX.Element }> = [
  { to: "/home", key: "navHome", Icon: HouseIcon },
  { to: "/day-planning", key: "navDayPlanning", Icon: CalendarIcon },
  { to: "/issy", key: "navAskIssy", Icon: RobotIcon },
  { to: "/games", key: "navGames", Icon: GamepadIcon },
];

export default function BottomNav() {
  const lang = useLang();
  return (
    <nav className={styles.nav}>
      {TABS.map(({ to, key, Icon }) => (
        <NavLink key={to} to={to} className={({ isActive }) => `${styles.tab} ${isActive ? styles.active : ""}`}>
          <Icon size={22} />
          <span>{t(lang, key)}</span>
        </NavLink>
      ))}
    </nav>
  );
}
