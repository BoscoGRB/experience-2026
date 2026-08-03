import type { ReactNode, SVGProps } from "react";
import type { ActivityType } from "../lib/activityType";

export type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 24, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ...props,
  };
}

// --- Bottom nav icons ---------------------------------------------------

export function HouseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 11.5 12 4l8.5 7.5" />
      <path d="M5.5 10v9a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-9" />
      <path d="M9.5 20v-5.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V20" />
    </svg>
  );
}

export function CalendarIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.5h17" />
      <path d="M8 3v4M16 3v4" />
      <circle cx="8" cy="13.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="13.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="16" cy="13.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="8" cy="17" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function RobotIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3v2.5" />
      <circle cx="12" cy="2.4" r="0.9" fill="currentColor" stroke="none" />
      <rect x="5" y="5.5" width="14" height="10" rx="3.5" />
      <circle cx="9.2" cy="10.3" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="14.8" cy="10.3" r="1.2" fill="currentColor" stroke="none" />
      <path d="M9.5 13h5" />
      <path d="M8.5 18.5v-2.7M15.5 18.5v-2.7" />
      <path d="M8.5 20.5h7" />
    </svg>
  );
}

export function GamepadIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6.5 7.5h11a4 4 0 0 1 4 4.4l-.6 4.4a2.6 2.6 0 0 1-4.6 1.3L15 16h-6l-1.3 1.6a2.6 2.6 0 0 1-4.6-1.3l-.6-4.4a4 4 0 0 1 4-4.4Z" />
      <path d="M8.3 10.2v3M6.8 11.7h3" />
      <circle cx="16" cy="10.7" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12.7" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

// --- Session/activity type icons ----------------------------------------

export function TravelIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 15.5 20 8c1-.45 1.6.5.8 1.2L15 14l.9 5.3-2.1 1-2-4.7-3 1.9.3 2.3-1.5.7-1-3-3-1 .7-1.5 2.3.3 1.9-3Z" />
    </svg>
  );
}

export function WelcomeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4.5" y="3.5" width="9" height="17" rx="1.5" />
      <circle cx="10.8" cy="12" r="0.9" fill="currentColor" stroke="none" />
      <path d="M15.5 8.5 19.5 12l-4 3.5" />
      <path d="M13.5 12h6" />
    </svg>
  );
}

export function TourIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 21s6.5-6.1 6.5-11A6.5 6.5 0 0 0 5.5 10c0 4.9 6.5 11 6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  );
}

export function PresentationIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="4.5" width="18" height="11" rx="2" />
      <path d="M9 20h6M12 15.5V20" />
      <path d="M6.5 12.5l2.7-3 2.3 2 3-3.5" />
    </svg>
  );
}

export function LunchIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 3v6a2 2 0 0 0 4 0V3" />
      <path d="M9 9v12" />
      <path d="M16 3c-1.5 0-2.5 1.6-2.5 4s1 4 2.5 4" />
      <path d="M16 3v18" />
    </svg>
  );
}

export function MeetingIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="9" cy="8.5" r="2.6" />
      <circle cx="16" cy="9.5" r="2.1" />
      <path d="M3.8 19c.4-3 2.6-5 5.2-5s4.8 2 5.2 5" />
      <path d="M14.7 14.3c2 .2 3.6 2 3.9 4.7" />
    </svg>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3c.4 3.4 1.6 4.6 5 5-3.4.4-4.6 1.6-5 5-.4-3.4-1.6-4.6-5-5 3.4-.4 4.6-1.6 5-5Z" />
      <path d="M19 15c.2 1.4.7 1.9 2.1 2.1-1.4.2-1.9.7-2.1 2.1-.2-1.4-.7-1.9-2.1-2.1 1.4-.2 1.9-.7 2.1-2.1Z" />
    </svg>
  );
}

// --- Games grid icons -----------------------------------------------------

export function WordSearchIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="3" width="12" height="12" rx="1.5" />
      <path d="M6 6.5h6M6 9.5h6M6 12.5h3.5" />
      <circle cx="16.5" cy="16.5" r="3" />
      <path d="M18.7 18.7 21 21" />
    </svg>
  );
}

export function Grid2048Icon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.5" />
      <rect x="13" y="3.5" width="7.5" height="7.5" rx="1.5" />
      <rect x="3.5" y="13" width="7.5" height="7.5" rx="1.5" />
      <rect x="13" y="13" width="7.5" height="7.5" rx="1.5" />
    </svg>
  );
}

export function MeditationIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="6" r="2.2" />
      <path d="M4.5 17c1-3 3-4.5 4.7-4.5l2.8 2 2.8-2c1.7 0 3.7 1.5 4.7 4.5" />
      <path d="M3.5 19.5h17" />
    </svg>
  );
}

export function SudokuIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <path d="M9.5 3.5v17M14.5 3.5v17M3.5 9.5h17M3.5 14.5h17" />
      <circle cx="6.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="12" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="12" cy="17.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function RunnerRobotIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="14" cy="4.5" r="1.6" />
      <path d="M13 6.5 9 9l1.5 3-3 2.5" />
      <path d="M13 6.5l3.5 2 .5 4-2.5 2" />
      <path d="M12.5 12l-3.5 1.5-1.5 4M14 13l2.5 1 1 4" />
    </svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

// Deliberately filled (not the stroke-only line style every other icon
// here uses) — at the tiny badge size this renders at, a thin outline
// triangle disappears; a solid shape reads clearly.
export function PlayBadgeIcon({ size = 24, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

// --- Header controls -----------------------------------------------------

export function SunIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.6M12 18.9v2.6M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M2.5 12h2.6M18.9 12h2.6M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a6.8 6.8 0 0 0 9.5 9.5Z" />
    </svg>
  );
}

export const ACTIVITY_ICONS: Record<ActivityType, (props: IconProps) => ReturnType<typeof RobotIcon>> = {
  travel: TravelIcon,
  welcome: WelcomeIcon,
  tour: TourIcon,
  presentation: PresentationIcon,
  lunch: LunchIcon,
  meeting: MeetingIcon,
  generic: SparkleIcon,
};

// A small wrapper that plays a gentle CSS animation around any icon — the
// "lightweight animated SVG" alternative called out in the brief instead of
// pulling in a Lottie runtime for a few looping decorative icons.
export function AnimatedIconFrame({
  children,
  motion = "float",
}: {
  children: ReactNode;
  motion?: "float" | "spin-slow" | "pulse";
}) {
  return <span className={`icon-anim icon-anim-${motion}`}>{children}</span>;
}
