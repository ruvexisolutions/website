import { useEffect, useMemo, useState } from "react";
import { RuvexiApi } from "./api-client";
import { getRoleConfig } from "./role-permissions";

export interface BranchSummary {
  id: string;
  name?: string;
  code?: string;
}

function isConsolidatedBranchLabel(value?: string): boolean {
  const norm = (value || "").trim().toLowerCase();
  return (
    !norm ||
    norm === "all" ||
    norm === "all centers" ||
    norm === "all branches" ||
    norm === "consolidated" ||
    norm.startsWith("all centers (") ||
    norm.startsWith("all branches (")
  );
}

export function isUserBranchLocked(user: unknown): boolean {
  const role = (user as { role?: string } | null | undefined)?.role;
  const canManageBranches = getRoleConfig(role).capabilities.canManageBranches;
  return (
    !canManageBranches &&
    Boolean((user as { branchId?: string } | null | undefined)?.branchId)
  );
}

export function resolveActiveBranchId(
  branches: BranchSummary[],
  user: unknown,
  activeBranch?: string,
  salonBranch?: string
): string | undefined {
  const lockedBranchId = isUserBranchLocked(user)
    ? (user as { branchId?: string } | null | undefined)?.branchId
    : undefined;
  if (lockedBranchId) return lockedBranchId;
  const target = activeBranch !== undefined ? activeBranch : salonBranch;
  if (isConsolidatedBranchLabel(target)) return undefined;
  const matched = branches.find(
    (b) => b.id === target || b.name === target || b.code === target
  );
  return matched?.id;
}

export function filterByBranch<T>(
  items: T[],
  branchId: string | undefined,
  branchesCount: number,
  isUserLocked: boolean
): T[] {
  if (!branchId) return items;
  if (!isUserLocked && branchesCount <= 1) return items;
  return items.filter((item) => {
    const bId = (item as { branchId?: string | null }).branchId;
    return bId === branchId;
  });
}

export function useBranchScope(user: unknown, activeBranch?: string, salonBranch?: string) {
  const [branches, setBranches] = useState<BranchSummary[]>([]);

  useEffect(() => {
    let active = true;
    RuvexiApi.getBranches()
      .then((list: unknown) => {
        if (active && Array.isArray(list)) {
          setBranches(list as BranchSummary[]);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeBranch]);

  const isUserLocked = isUserBranchLocked(user);

  const effectiveBranchId = useMemo(
    () => resolveActiveBranchId(branches, user, activeBranch, salonBranch),
    [branches, user, activeBranch, salonBranch]
  );

  return { branches, effectiveBranchId, isUserLocked };
}
