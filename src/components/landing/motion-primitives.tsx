"use client";

import React from "react";
import { motion, useScroll, useSpring } from "framer-motion";

/**
 * Refined deceleration curve modeled after editorial luxury hospitality UI.
 * Avoids bouncy spring overshoot in favor of composed architectural settling.
 */
export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

interface EditorialRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  yOffset?: number;
  xOffset?: number;
}

/**
 * Viewport-triggered architectural entrance reveal.
 */
export function EditorialReveal({
  children,
  className,
  delay = 0,
  duration = 0.65,
  yOffset = 22,
  xOffset = 0,
}: EditorialRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset, x: xOffset }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface EditorialStaggerProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}

const staggerContainerVariants = {
  hidden: { opacity: 0 },
  visible: (staggerDelay: number) => ({
    opacity: 1,
    transition: {
      staggerChildren: staggerDelay,
      delayChildren: 0.05,
    },
  }),
};

const staggerItemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.55,
      ease: EDITORIAL_EASE,
    },
  },
};

/**
 * Staggered reveal container for Bento grids, metric strips, and feature rows.
 */
export function EditorialStagger({
  children,
  className,
  staggerDelay = 0.075,
}: EditorialStaggerProps) {
  return (
    <motion.div
      variants={staggerContainerVariants}
      custom={staggerDelay}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Individual staggered child item paired inside EditorialStagger.
 */
export function EditorialStaggerItem({
  children,
  className,
  hoverLift = false,
}: {
  children: React.ReactNode;
  className?: string;
  hoverLift?: boolean;
}) {
  return (
    <motion.div
      variants={staggerItemVariants}
      whileHover={hoverLift ? { y: -4, transition: { duration: 0.25, ease: EDITORIAL_EASE } } : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Hairline scroll-progress indicator anchored to the glass navigation pill.
 */
export function ScrollProgressRule() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX }}
      aria-hidden="true"
      className="h-[2px] w-full origin-left bg-gradient-to-r from-[#9E7651] via-[#36251D] to-[#B58E65] opacity-85"
    />
  );
}

const MARQUEE_ITEMS = [
  "HAIR ATELIERS",
  "DAY SPAS & WELLNESS",
  "MASTER BARBER CLUBS",
  "SCULPTED NAIL LOUNGES",
  "0% BOOKING COMMISSION",
  "META WHATSAPP CLOUD",
  "GRAM FORMULA VAULT",
  "GST E-INVOICING READY",
  "MULTI-BRANCH SYNC",
];

/**
 * Continuous editorial ticker band separating the hero showcase from operational mechanics.
 */
export function HospitalityMarqueeBanner() {
  const repeated = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <div className="relative w-full overflow-hidden border-y border-[#D9C8B3] bg-[#E8D8C4]/55 py-3.5 select-none">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-24 bg-gradient-to-r from-[#F2E7D5] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-24 bg-gradient-to-l from-[#F2E7D5] to-transparent" />
      <div className="animate-marquee flex items-center gap-8">
        {repeated.map((label, idx) => (
          <div key={`${label}-${idx}`} className="flex items-center gap-8 shrink-0">
            <span className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#5C473C] font-medium">
              {label}
            </span>
            <span className="h-1 w-1 rounded-full bg-[#9E7651]" aria-hidden="true" />
          </div>
        ))}
      </div>
    </div>
  );
}
