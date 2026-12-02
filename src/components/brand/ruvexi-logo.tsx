"use client";

import React from "react";

interface RuvexiLogoProps {
  className?: string;
  variant?: "full" | "icon" | "horizontal" | "light" | "dark";
  size?: "sm" | "md" | "lg" | "xl";
  showSubtitle?: boolean;
}

export function RuvexiLogo({
  className = "",
  variant = "dark",
  size = "md",
  showSubtitle = true,
}: RuvexiLogoProps) {
  const sizeMap = {
    sm: { text: "text-base", sub: "text-[8px]", accentW: 5, accentH: 7 },
    md: { text: "text-xl", sub: "text-[10px]", accentW: 6, accentH: 9 },
    lg: { text: "text-2xl", sub: "text-xs", accentW: 7, accentH: 11 },
    xl: { text: "text-3xl", sub: "text-sm", accentW: 9, accentH: 14 },
  };

  const currentSize = sizeMap[size];

  // Icon-only variant: diamond star mark in Espresso
  if (variant === "icon") {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-8 h-8"
          aria-hidden="true"
        >
          <path
            d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z"
            fill="#36251D"
          />
        </svg>
      </div>
    );
  }

  // "light" renders Cream (#F2E7D5) for Deep Espresso (#241710 / #36251D) backgrounds
  // "dark" / "full" / "horizontal" renders Espresso (#36251D) for Cream & Ivory backgrounds
  const isOnDark = variant === "light";
  const mainTextColor = isOnDark ? "text-[#F2E7D5]" : "text-[#36251D]";
  const subTextColor = isOnDark ? "text-[#E4CFB7]" : "text-[#756257]";
  const accentStroke = isOnDark ? "#E4CFB7" : "#A97843";

  return (
    <div className={`flex flex-col items-start select-none leading-none ${className}`}>
      <div className="relative flex items-baseline">
        <span
          className={`font-bold tracking-widest uppercase ${mainTextColor} ${currentSize.text}`}
          style={{ fontFamily: "inherit", letterSpacing: "0.18em" }}
        >
          RUVEX
        </span>
        <span className="relative inline-flex flex-col items-center">
          <svg
            width={currentSize.accentW}
            height={currentSize.accentH}
            viewBox="0 0 6 9"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute -top-[0.6em] left-1/2 -translate-x-1/2"
            aria-hidden="true"
          >
            <path
              d="M1 8 L5 1"
              stroke={accentStroke}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <span
            className={`font-bold tracking-widest uppercase ${mainTextColor} ${currentSize.text}`}
            style={{ letterSpacing: "0.18em" }}
          >
            I
          </span>
        </span>
      </div>

      {showSubtitle && (
        <span
          className={`tracking-[0.35em] uppercase font-medium ${subTextColor} ${currentSize.sub} mt-0.5`}
        >
          SOLUTIONS
        </span>
      )}
    </div>
  );
}
