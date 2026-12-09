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
    sm: { text: "text-base", sub: "text-[8px]", accentW: 7, accentH: 7 },
    md: { text: "text-xl", sub: "text-[10px]", accentW: 8, accentH: 8 },
    lg: { text: "text-2xl", sub: "text-xs", accentW: 10, accentH: 10 },
    xl: { text: "text-3xl", sub: "text-sm", accentW: 12, accentH: 12 },
  };

  const currentSize = sizeMap[size];

  // Icon-only variant: Cream & Espresso Ruvexi badge mark
  if (variant === "icon") {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <img
          src="/logo.png"
          alt="Ruvexi Solutions"
          className="w-8 h-8 rounded-lg object-cover"
        />
      </div>
    );
  }

  // "light" renders Cream (#F2E7D5) for Deep Espresso (#241710 / #36251D) backgrounds
  // "dark" / "full" / "horizontal" renders Espresso (#36251D) for Cream & Ivory backgrounds
  const isOnDark = variant === "light";
  const mainTextColor = isOnDark ? "text-[#F2E7D5]" : "text-[#36251D]";
  const subTextColor = isOnDark ? "text-[#E4CFB7]" : "text-[#756257]";
  const accentFill = isOnDark ? "#E4CFB7" : "#B58450";

  return (
    <div className={`inline-flex flex-col items-center select-none leading-none ${className}`}>
      <div className="relative flex items-baseline">
        <span
          className={`font-bold tracking-widest uppercase ${mainTextColor} ${currentSize.text}`}
          style={{ fontFamily: "inherit", letterSpacing: "0.18em" }}
        >
          RUVEX
        </span>
        <span className="relative inline-flex items-baseline justify-center">
          <svg
            width={currentSize.accentW}
            height={currentSize.accentH}
            viewBox="0 0 8 8"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute -top-[0.44em] left-1/2 -translate-x-[35%]"
            aria-hidden="true"
          >
            <polygon points="4.5,0 8,0 3.5,8 0,8" fill={accentFill} />
          </svg>
          <span
            className={`font-bold uppercase tracking-normal ${mainTextColor} ${currentSize.text}`}
            style={{ fontFamily: "inherit", letterSpacing: 0 }}
          >
            I
          </span>
        </span>
      </div>

      {showSubtitle && (
        <span
          className={`tracking-[0.35em] uppercase font-medium ${subTextColor} ${currentSize.sub} mt-1 pl-[0.35em]`}
        >
          SOLUTIONS
        </span>
      )}
    </div>
  );
}
