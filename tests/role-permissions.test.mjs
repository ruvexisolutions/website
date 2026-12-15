import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const srcPath = path.resolve(process.cwd(), "src/lib/role-permissions.ts");
const tsSource = fs.readFileSync(srcPath, "utf8");
const jsCode = ts.transpileModule(tsSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const mod = { exports: {} };
const fn = new Function("exports", "module", "require", jsCode);
fn(mod.exports, mod, require);

const {
  normalizeRole,
  normalizeBillingMode,
  getRoleConfig,
  canAccessTab,
} = mod.exports;

test("normalizeRole normalizes staff and stylist aliases to SALON_STAFF", () => {
  assert.equal(normalizeRole("SALON_STAFF"), "SALON_STAFF");
  assert.equal(normalizeRole("staff"), "SALON_STAFF");
  assert.equal(normalizeRole("stylist"), "SALON_STAFF");
  assert.equal(normalizeRole("SALON_RECEPTIONIST"), "SALON_RECEPTIONIST");
  assert.equal(normalizeRole("SALON_MANAGER"), "SALON_MANAGER");
});

test("normalizeBillingMode resolves valid modes and falls back to receptionist", () => {
  assert.equal(normalizeBillingMode("staff_self_billing"), "staff_self_billing");
  assert.equal(normalizeBillingMode("receptionist"), "receptionist");
  assert.equal(normalizeBillingMode(null), "receptionist");
  assert.equal(normalizeBillingMode("unknown"), "receptionist");
});

test("SALON_STAFF config locks POS in receptionist mode and enables self-billing in staff_self_billing mode", () => {
  const deskModeCfg = getRoleConfig("SALON_STAFF", "receptionist");
  assert.equal(deskModeCfg.capabilities.canCreateBilling, false);
  assert.equal(deskModeCfg.defaultTab, "customers");
  assert.equal(canAccessTab("SALON_STAFF", "pos", "receptionist"), false);
  assert.equal(canAccessTab("SALON_STAFF", "frontdesk", "receptionist"), false);
  assert.equal(canAccessTab("SALON_STAFF", "customers", "receptionist"), true);
  assert.equal(canAccessTab("SALON_STAFF", "calendar", "receptionist"), true);

  const selfBillCfg = getRoleConfig("SALON_STAFF", "staff_self_billing");
  assert.equal(selfBillCfg.capabilities.canCreateBilling, true);
  assert.equal(selfBillCfg.defaultTab, "pos");
  assert.equal(canAccessTab("SALON_STAFF", "pos", "staff_self_billing"), true);
  assert.equal(canAccessTab("SALON_STAFF", "frontdesk", "staff_self_billing"), true);
  assert.equal(canAccessTab("SALON_STAFF", "customers", "staff_self_billing"), true);
});

test("SALON_STAFF is denied manager, register, analytics, and settings tabs in both billing modes", () => {
  const deniedTabs = [
    "overview",
    "staff",
    "inventory",
    "expenses",
    "reports",
    "followups",
    "settings",
    "subscription",
    "marketing",
  ];
  for (const mode of ["receptionist", "staff_self_billing"]) {
    for (const tab of deniedTabs) {
      assert.equal(
        canAccessTab("SALON_STAFF", tab, mode),
        false,
        `Expected SALON_STAFF to be denied ${tab} under ${mode}`
      );
    }
  }
});

test("SALON_RECEPTIONIST and SALON_MANAGER keep billing access regardless of billingMode", () => {
  for (const mode of ["receptionist", "staff_self_billing"]) {
    assert.equal(getRoleConfig("SALON_RECEPTIONIST", mode).capabilities.canCreateBilling, true);
    assert.equal(getRoleConfig("SALON_MANAGER", mode).capabilities.canCreateBilling, true);
    assert.equal(canAccessTab("SALON_RECEPTIONIST", "pos", mode), true);
    assert.equal(canAccessTab("SALON_RECEPTIONIST", "frontdesk", mode), true);
    assert.equal(canAccessTab("SALON_MANAGER", "settings", mode), true);
  }
});
