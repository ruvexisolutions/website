"use client";

import React from "react";
import { useRuvexi } from "@/lib/ruvexi-context";
import { getRoleConfig } from "@/lib/role-permissions";
import { Crown, Headphones, Scissors } from "lucide-react";

interface RoleSwitcherProps {
  variant?: "pill" | "sidebar";
  billingMode?: string | null;
  onRoleSwitched?: (role: any) => void;
}

/**
 * Verified Role Badge: Displays the authenticated user's active role.
 * Role-switching buttons have been eliminated in accordance with production RBAC architecture.
 */
export function RoleSwitcher({ billingMode }: RoleSwitcherProps) {
  const { user, salon } = useRuvexi();
  const effectiveMode =
    billingMode ??
    (user as any)?.effectiveBillingMode ??
    (salon as any)?.effectiveBillingMode ??
    (salon as any)?.billingMode;
  const config = getRoleConfig(user?.role, effectiveMode);
  const isManager = config.role === "SALON_MANAGER";
  const isStaff = config.role === "SALON_STAFF";

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold tracking-wide ${config.badgeClasses}`}
      title={`Authenticated session role: ${config.label} — ${config.badge}`}
    >
      {isManager ? (
        <Crown className="w-3 h-3" />
      ) : isStaff ? (
        <Scissors className="w-3 h-3" />
      ) : (
        <Headphones className="w-3 h-3" />
      )}
      <span>{config.shortTitle}</span>
    </div>
  );
}
