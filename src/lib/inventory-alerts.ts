export interface InventoryAlertCandidate {
  id: string;
  name: string;
  currentStock: number;
  baselineStock?: number;
  minThreshold?: number;
  unit?: string;
  isLowStock?: boolean;
  lowStockMessage?: string | null;
  stockPercentage?: number;
}

export function getStockBaseline(item: InventoryAlertCandidate): number {
  const curr = Math.max(0, Number(item.currentStock ?? 0));
  const base = Math.max(0, Number(item.baselineStock ?? 0));
  return base > 0 ? Math.max(base, curr) : curr;
}

export function getStockPercentage(item: InventoryAlertCandidate): number {
  const curr = Math.max(0, Number(item.currentStock ?? 0));
  if (curr <= 0) return 0;
  const base = Math.max(0, Number(item.baselineStock ?? 0));
  if (base > 0) {
    return Math.max(0, Math.min(100, Math.round((curr * 100) / base)));
  }
  const minThr = Math.max(0, Number(item.minThreshold ?? 0));
  if (minThr > 0 && curr <= minThr) {
    return Math.min(29, Math.max(1, Math.round((curr * 100) / Math.max(1, minThr * 4))));
  }
  return 100;
}

export function isInventoryRunningOutOfStock(item: InventoryAlertCandidate): boolean {
  const curr = Number(item.currentStock ?? 0);
  if (curr <= 0) return true;
  const base = Number(item.baselineStock ?? 0);
  if (base > 0) {
    return curr * 100 < base * 30;
  }
  const minThr = Number(item.minThreshold ?? 0);
  return minThr > 0 ? curr <= minThr : false;
}

export function formatRunningOutOfStockMessage(item: InventoryAlertCandidate): string {
  const curr = Math.max(0, Number(item.currentStock ?? 0));
  const pct = getStockPercentage(item);
  const unitLabel = item.unit || "units";
  return `${item.name} is running out of stock (${pct}% left — ${curr} ${unitLabel} remaining)`;
}
