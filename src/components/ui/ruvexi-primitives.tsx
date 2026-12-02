"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface RuvexiButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export const RuvexiButton = React.forwardRef<HTMLButtonElement, RuvexiButtonProps>(
  ({ variant = "primary", size = "md", loading = false, disabled, className, children, ...props }, ref) => {
    const variants = {
      primary:
        "bg-[#36251D] text-[#F2E7D5] hover:bg-[#241710] active:scale-[0.99] font-semibold shadow-sm",
      secondary:
        "bg-[#FBF8F2] text-[#36251D] border border-[#D9C8B3] hover:bg-[#E4CFB7] font-medium",
      ghost:
        "bg-transparent text-[#756257] hover:text-[#36251D] hover:bg-[#E4CFB7]/60",
      danger:
        "bg-[#A64D42]/10 text-[#A64D42] border border-[#A64D42]/30 hover:bg-[#A64D42]/20 font-medium",
    };
    const sizes = {
      sm: "h-9 px-3.5 text-xs rounded-xl",
      md: "h-10 px-4 text-sm rounded-xl",
      lg: "h-11 px-5 text-sm rounded-xl",
    };
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        {...props}
        className={cn(
          "inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36251D]",
          variants[variant],
          sizes[size],
          className
        )}
      >
        {loading && (
          <span
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin"
          />
        )}
        {children}
      </button>
    );
  }
);
RuvexiButton.displayName = "RuvexiButton";

export const RuvexiInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }
>(({ className, label, error, id, ...props }, ref) => {
  const generatedId = React.useId();
  const inputId = id || generatedId;
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-[#756257]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        ref={ref}
        className={cn(
          "w-full h-11 px-3.5 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] text-sm text-[#36251D] placeholder:text-[#9A8678] focus:outline-none focus:border-[#36251D] focus:ring-1 focus:ring-[#36251D]/30 transition-colors disabled:opacity-50",
          error && "border-[#A64D42] focus:border-[#A64D42]",
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-[#A64D42]">{error}</p>}
    </div>
  );
});
RuvexiInput.displayName = "RuvexiInput";

export function RuvexiBadge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "gold" | "espresso" | "success" | "warning" | "error" | "info" | "neutral";
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    gold: "bg-[#E4CFB7] text-[#36251D] border-[#D9C8B3]",
    espresso: "bg-[#36251D] text-[#F2E7D5] border-[#36251D]",
    success: "bg-[#526B55]/12 text-[#526B55] border-[#526B55]/30",
    warning: "bg-[#A97843]/12 text-[#A97843] border-[#A97843]/30",
    error: "bg-[#A64D42]/12 text-[#A64D42] border-[#A64D42]/30",
    info: "bg-[#526D7A]/12 text-[#526D7A] border-[#526D7A]/30",
    neutral: "bg-[#E8D8C4] text-[#756257] border-[#D9C8B3]",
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
      className={cn("animate-pulse rounded-xl bg-[#E8D8C4]", className)}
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
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3]">
      {icon && (
        <div className="w-12 h-12 rounded-2xl bg-[#E8D8C4] border border-[#D9C8B3] flex items-center justify-center text-[#36251D] mb-4">
          {icon}
        </div>
      )}
      <h3 className="font-serif text-xl font-semibold text-[#36251D] mb-1.5">{title}</h3>
      <p className="text-sm text-[#756257] max-w-md mb-5">{description}</p>
      {action}
    </div>
  );
}

export interface RuvexiSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options?: { value: string; label: string; disabled?: boolean }[];
}

export const RuvexiSelect = React.forwardRef<HTMLSelectElement, RuvexiSelectProps>(
  ({ className, label, error, id, options, children, ...props }, ref) => {
    const generatedId = React.useId();
    const selectId = id || generatedId;
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={selectId} className="block text-xs font-medium text-[#756257]">
            {label}
          </label>
        )}
        <select
          id={selectId}
          ref={ref}
          className={cn(
            "w-full h-11 px-3.5 rounded-xl bg-[#FBF8F2] border border-[#D9C8B3] text-sm text-[#36251D] focus:outline-none focus:border-[#36251D] focus:ring-1 focus:ring-[#36251D]/30 transition-colors disabled:opacity-50",
            error && "border-[#A64D42] focus:border-[#A64D42]",
            className
          )}
          {...props}
        >
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        {error && <p className="text-xs text-[#A64D42]">{error}</p>}
      </div>
    );
  }
);
RuvexiSelect.displayName = "RuvexiSelect";

export function RuvexiCard({
  className,
  children,
  elevated = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { elevated?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#D9C8B3] shadow-sm transition-colors",
        elevated ? "bg-[#FFFDF9]" : "bg-[#FBF8F2]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface RuvexiConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "espresso" | "gold" | "danger";
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function RuvexiConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "espresso",
  loading = false,
  onConfirm,
  onCancel,
}: RuvexiConfirmDialogProps) {
  const titleId = React.useId();
  const descId = React.useId();
  const confirmBtnRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return;
    confirmBtnRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#241710]/60 backdrop-blur-sm"
      role="presentation"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#FFFDF9] border border-[#D9C8B3] p-6 shadow-xl"
      >
        <h3 id={titleId} className="font-serif text-xl font-semibold text-[#36251D] mb-2">
          {title}
        </h3>
        <p id={descId} className="text-sm text-[#756257] mb-6 leading-relaxed">
          {description}
        </p>
        <div className="flex items-center justify-end gap-3">
          <RuvexiButton type="button" variant="secondary" size="sm" disabled={loading} onClick={onCancel}>
            {cancelLabel}
          </RuvexiButton>
          <RuvexiButton
            ref={confirmBtnRef}
            type="button"
            variant={tone === "danger" ? "danger" : "primary"}
            size="sm"
            loading={loading}
            disabled={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </RuvexiButton>
        </div>
      </div>
    </div>
  );
}
