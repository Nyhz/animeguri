import { Outlet } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Onboarding } from "@/features/onboarding/Onboarding";
import { CommandPalette, usePaletteShortcut } from "@/features/search/CommandPalette";
import { useAiringRefresh } from "@/library/hooks";
import { CompletionPanel } from "@/library/ui/CompletionPanel";
import { useBackShortcuts } from "./BackButton";
import { MAIN_SCROLL_ID } from "./constants";
import { SpineRail } from "./SpineRail";
import { TopBar } from "./TopBar";
import { UpdateNotice } from "./UpdateNotice";

export function Layout() {
  usePaletteShortcut();
  useBackShortcuts();
  useAiringRefresh();
  return (
    <div className="flex h-full">
      <SpineRail />
      {/* `layoutScroll` para que la transición portada → ficha mida bien dentro del scroll. */}
      <motion.main
        id={MAIN_SCROLL_ID}
        data-scroll-restoration-id={MAIN_SCROLL_ID}
        layoutScroll
        className="relative min-w-0 flex-1 overflow-y-scroll [scrollbar-gutter:stable]"
      >
        <TopBar />
        <Outlet />
      </motion.main>
      <CommandPalette />
      <CompletionPanel />
      <UpdateNotice />
      <Onboarding />
    </div>
  );
}
