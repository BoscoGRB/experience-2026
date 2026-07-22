import type { ReactNode } from "react";
import BottomNav from "./BottomNav";
import styles from "./AppShell.module.css";

// Persistent chrome for every signed-in screen except the Landing hero.
// Each screen renders its own ScreenHeader (which supplies the scrollable
// padded body), so this just adds the fixed bottom tab bar underneath.
export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      {children}
      <BottomNav />
    </div>
  );
}
