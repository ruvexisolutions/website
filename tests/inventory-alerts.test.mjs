import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const srcPath = path.resolve(process.cwd(), "src/lib/inventory-alerts.ts");
const tsSource = fs.readFileSync(srcPath, "utf8");
const jsCode = ts.transpileModule(tsSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const mod = { exports: {} };
const fn = new Function("exports", "module", "require", jsCode);
fn(mod.exports, mod, require);
const {
  getStockBaseline,
  getStockPercentage,
  isInventoryRunningOutOfStock,
  formatRunningOutOfStockMessage,
} = mod.exports;

test("inventory running-out-of-stock rule triggers strictly below 30% of baseline", () => {
  const full = { id: "inv_1", name: "Keratin Elixir", currentStock: 100, baselineStock: 100, minThreshold: 5, unit: "ml" };
  assert.equal(getStockBaseline(full), 100);
  assert.equal(getStockPercentage(full), 100);
  assert.equal(isInventoryRunningOutOfStock(full), false);

  const at30 = { ...full, currentStock: 30 };
  assert.equal(getStockPercentage(at30), 30);
  assert.equal(isInventoryRunningOutOfStock(at30), false);

  const at29 = { ...full, currentStock: 29 };
  assert.equal(getStockPercentage(at29), 29);
  assert.equal(isInventoryRunningOutOfStock(at29), true);
  assert.equal(
    formatRunningOutOfStockMessage(at29),
    "Keratin Elixir is running out of stock (29% left — 29 ml remaining)"
  );

  const zero = { ...full, currentStock: 0 };
  assert.equal(getStockPercentage(zero), 0);
  assert.equal(isInventoryRunningOutOfStock(zero), true);
  assert.equal(
    formatRunningOutOfStockMessage(zero),
    "Keratin Elixir is running out of stock (0% left — 0 ml remaining)"
  );
});

test("restock above prior baseline raises baseline reference", () => {
  const restocked = { id: "inv_2", name: "Argan Oil", currentStock: 200, baselineStock: 100, unit: "ml" };
  assert.equal(getStockBaseline(restocked), 200);
  assert.equal(isInventoryRunningOutOfStock({ ...restocked, baselineStock: 200, currentStock: 60 }), false);
  assert.equal(isInventoryRunningOutOfStock({ ...restocked, baselineStock: 200, currentStock: 59 }), true);
});

test("legacy items without baselineStock fall back to minThreshold", () => {
  const legacyLow = { id: "inv_3", name: "Legacy Gel", currentStock: 3, minThreshold: 5, unit: "pcs" };
  assert.equal(isInventoryRunningOutOfStock(legacyLow), true);

  const legacyOk = { id: "inv_4", name: "Legacy Mask", currentStock: 8, minThreshold: 5, unit: "pcs" };
  assert.equal(isInventoryRunningOutOfStock(legacyOk), false);
});
