import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { House, ArrowLeftRight, ChartPie, Settings } from "lucide-react";
import { getMotionPreset, prefersReducedMotion } from "../motion/presets";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "خانه", icon: <House className="h-[22px] w-[22px]" /> },
  { to: "/transactions", label: "تراکنش‌ها", icon: <ArrowLeftRight className="h-[22px] w-[22px]" /> },
  { to: "/insights", label: "تحلیل", icon: <ChartPie className="h-[22px] w-[22px]" /> },
  { to: "/settings", label: "تنظیمات", icon: <Settings className="h-[22px] w-[22px]" /> },
];

export default function BottomNav() {
  const reduced = prefersReducedMotion();
  const tabPreset = getMotionPreset("tabTransition", reduced);

  return (
    <nav
      dir="rtl"
      aria-label="ناوبری اصلی"
      className="glass glow fixed bottom-5 inset-x-5 z-40 rounded-full md:hidden"
    >
      <ul className="flex items-center justify-around h-14 px-2">
        {NAV_ITEMS.map((item) => (
          <li key={item.to} className="flex-1 flex justify-center">
            <NavLink
              to={item.to}
              end={item.to === "/"}
              aria-label={item.label}
              className={({ isActive }) =>
                [
                  "relative flex items-center justify-center w-11 h-11 rounded-full transition-colors",
                  isActive ? "text-foreground" : "text-muted hover:text-foreground",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-full"
                      transition={tabPreset.transition}
                    />
                  )}
                  <span className="relative">{item.icon}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
