"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";

export function AppEntrance({ children }: { children: ReactNode }) {
  const [showSplash, setShowSplash] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const alreadyEntered =
      window.sessionStorage.getItem("nuvia:entered") === "1";

    if (prefersReduced || alreadyEntered) {
      queueMicrotask(() => setReady(true));
      return;
    }

    window.sessionStorage.setItem("nuvia:entered", "1");
    queueMicrotask(() => {
      setShowSplash(true);
      setReady(true);
    });

    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, 520);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <AnimatePresence>
        {showSplash ? (
          <motion.div
            key="nuvia-splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-primary via-forest to-forest-deep text-white"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.04 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center gap-3"
            >
              <div className="flex size-16 items-center justify-center rounded-2xl bg-white/10 shadow-2xl ring-1 ring-white/20 backdrop-blur-sm">
                <svg viewBox="0 0 512 512" className="size-12">
                  <path
                    d="M138 358V176c0-18 22-26 34-12l114 136c10 12 28 5 28-11v-76"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="48"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M290 222c0-70 46-114 118-112-2 68-48 112-118 112Z"
                    fill="#8BE0BA"
                  />
                  <circle cx="358" cy="342" r="24" fill="#E2A452" />
                </svg>
              </div>
              <span className="font-display text-xl font-bold tracking-tight text-white">
                Nuvia
              </span>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.div
        initial={false}
        animate={{ opacity: ready ? 1 : 0, y: ready ? 0 : 8 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </>
  );
}
