"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface RuvexiButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function RuvexiButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: RuvexiButtonProps) {
  const variants = {
    primary:
      "bg-[#D6B875] text-[#09090B] hover:bg-[#C5A55E] active:scale-[0.99] font-semibold shadow-sm",
    secondary:
      "bg-[#202026] text-[#F5F1E8] border border-[#2B2B32] hover:bg-[#27272F] font-medium",
    ghost:
      "bg-transparent text-[#A1A1AA] hover:text-[#F5F1E8] hover:bg-[#202026]",
    danger:
      "bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30 hover:bg-[#EF4444]/25 font-medium",
  };
  const sizes = {
    sm: "h-8 px-3 text-xs rounded-lg",
    md: "h-10 px-4 text-sm rounded-xl",
    lg: "h-11 px-5 text-sm rounded-xl",
  };
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6B875]",
        variants[variant],
        sizes[size],
        className
      )}
    />
  );
}

export const RuvexiInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    {...props}
    className={cn(
      "w-full h-10 px-3.5 rounded-xl bg-[#141418] border border-[#2B2B32] text-sm text-[#F5F1E8] placeholder:text-[#71717A] focus:outline-none focus:border-[#D6B875] focus:ring-1 focus:ring-[#D6B875] transition-colors",
      className
    )}
  />
));
RuvexiInput.displayName = "RuvexiInput";

export function RuvexiBadge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: "champagne" | "success" | "warning" | "error" | "info" | "neutral";
  className?: string;
  children: React.ReactNode;
}) {
  const tones = {
    champagne: "bg-[#D6B875]/15 text-[#D6B875] border-[#D6B875]/30",
    success: "bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30",
    warning: "bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30",
    error: "bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30",
    info: "bg-[#60A5FA]/15 text-[#60A5FA] border-[#60A5FA]/30",
    neutral: "bg-[#202026] text-[#A1A1AA] border-[#2B2B32]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function RuvexiSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-xl bg-[#202026]", className)}
    />
  );
}

export function RuvexiEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl bg-[#141418] border border-[#2B2B32]">
      {icon && (
        <div className="w-12 h-12 rounded-2xl bg-[#202026] border border-[#2B2B32] flex items-center justify-center text-[#D6B875] mb-4">
          {icon}
        </div>
      )}
      <h3 className="font-serif text-xl font-semibold text-[#F5F1E8] mb-1.5">{title}</h3>
      <p className="text-sm text-[#A1A1AA] max-w-md mb-5">{description}</p>
      {action}
    </div>
  );
}
