"use client";

import React, { useState, forwardRef } from "react";
import { Eye, EyeOff } from "lucide-react";

interface AuthInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  icon?: React.ReactNode;
  isPassword?: boolean;
}

export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(
  ({ label, id, error, icon, isPassword = false, type = "text", className = "", ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const inputId = id || `input-${label.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
    const effectiveType = isPassword ? (showPassword ? "text" : "password") : type;

    return (
      <div className="space-y-1.5 w-full text-left">
        <label
          htmlFor={inputId}
          className="block text-[13px] font-medium text-[#756257] select-none"
        >
          {label}
        </label>

        <div className="relative">
          {icon && (
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A8678] pointer-events-none flex items-center justify-center">
              {icon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            type={effectiveType}
            className={`w-full h-11 bg-[#FFFDF9] border rounded-xl text-sm text-[#36251D] placeholder-[#9A8678] transition-colors ${
              icon ? "pl-10" : "pl-3.5"
            } ${isPassword ? "pr-11" : "pr-3.5"} ${
              error
                ? "border-[#A64D42] focus:border-[#A64D42] focus:ring-1 focus:ring-[#A64D42]"
                : "border-[#D9C8B3] focus:border-[#36251D] focus:ring-1 focus:ring-[#36251D]"
            } focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
            {...props}
          />

          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9A8678] hover:text-[#36251D] transition-colors p-1 rounded focus:outline-none focus:ring-1 focus:ring-[#36251D]"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          )}
        </div>

        {error && (
          <p className="text-xs text-[#F87171] mt-1 flex items-center gap-1 font-normal">
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);

AuthInput.displayName = "AuthInput";
