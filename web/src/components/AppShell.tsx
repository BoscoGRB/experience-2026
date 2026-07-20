import type { ReactNode } from "react";
import BottomNav from "./BottomNav";
import styles from "./AppShell.module.css";

// Persistent chrome for every signed-in screen except the Landing hero:
// scrollable content area plus the fixed bottom tab bar.
export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <div className={styles.content}>{children}</div>
      <BottomNav />
    </div>
  );
}
