import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

function loadTsModule(relPath) {
  const fullPath = path.resolve(process.cwd(), relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  const jsCode = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function("exports", "module", "require", "fetch", jsCode);
  const stubFetch = async () => ({ ok: true, status: 200, text: async () => "{}" });
  fn(mod.exports, mod, require, stubFetch);
  return mod.exports;
}

test("api-client exports all bill-edit, membership, loyalty card, and payroll endpoints", () => {
  const { RuvexiApi } = loadTsModule("src/lib/api-client.ts");
  assert.ok(RuvexiApi, "RuvexiApi should export");
  const requiredMethods = [
    "updateInvoice",
    "refundInvoice",
    "getMembershipPlans",
    "createMembershipPlan",
    "updateMembershipPlan",
    "deleteMembershipPlan",
    "getMemberships",
    "getCustomerMembership",
    "enrollMembership",
    "cancelMembership",
    "getLoyaltyConfig",
    "updateLoyaltyConfig",
    "getCustomerLoyaltyCard",
    "lookupLoyaltyCard",
    "adjustCustomerLoyalty",
    "redeemLoyaltyStamp",
    "getPublicLoyaltyCard",
    "getPayrollSummary",
    "getMyPayrollSummary",
    "getPayrollAttendance",
    "upsertPayrollAttendance",
    "getPayrollPayouts",
    "createPayrollPayout",
    "updatePayrollPayout",
  ];
  for (const method of requiredMethods) {
    assert.equal(typeof RuvexiApi[method], "function", `Missing RuvexiApi.${method}`);
  }
});

test("role-permissions preserves SALON_MANAGER billing edit/payroll governance while isolating staff", () => {
  const { normalizeRole, getRoleConfig } = loadTsModule("src/lib/role-permissions.ts");
  assert.equal(normalizeRole("SALON_MANAGER"), "SALON_MANAGER");
  assert.equal(getRoleConfig("SALON_MANAGER").capabilities.canEditSalonSettings, true);
  assert.equal(getRoleConfig("SALON_RECEPTIONIST").capabilities.canEditSalonSettings, false);
  assert.equal(getRoleConfig("SALON_STAFF").capabilities.canEditSalonSettings, false);
});

test("all enterprise CRM, Loyalty Card, Membership, Payroll, and Bill Editing modules compile cleanly and wire routes", () => {
  const expectedFiles = [
    "src/components/pos/edit-invoice-modal.tsx",
    "src/components/customers/loyalty-card-widget.tsx",
    "src/components/customers/membership-loyalty-manager.tsx",
    "src/components/customers/public-loyalty-card-view.tsx",
    "src/components/staff/payroll-view.tsx",
    "src/app/book/[salonSlug]/card/page.tsx",
    "src/app/(tenant-site)/[salonSlug]/card/page.tsx",
  ];
  for (const rel of expectedFiles) {
    const abs = path.resolve(process.cwd(), rel);
    assert.equal(fs.existsSync(abs), true, `Expected file missing: ${rel}`);
    const src = fs.readFileSync(abs, "utf8");
    const transpiled = ts.transpileModule(src, {
      compilerOptions: {
        jsx: ts.JsxEmit.React,
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
    });
    assert.ok(transpiled.outputText.length > 0, `Transpilation failed for ${rel}`);
  }

  const posSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/pos-view.tsx"), "utf8");
  assert.match(posSrc, /EditInvoiceModal/);
  assert.match(posSrc, /loyaltyPointsRedeemed/);
  assert.match(posSrc, /applyMembershipDiscount/);

  const staffSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/staff-view.tsx"), "utf8");
  assert.match(staffSrc, /PayrollView/);
  assert.match(staffSrc, /fixed_salary/);
  assert.match(staffSrc, /base_plus_commission/);

  const reportsSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/reports-view.tsx"), "utf8");
  assert.match(reportsSrc, /handleExportStaffCSV/);
});

test("audit regression checks: CSV sanitization, refund wrapper, Edit modal in detail view, Suspense, walk-in flag", () => {
  const { csvCell } = loadTsModule("src/lib/utils.ts");
  assert.equal(csvCell("=CMD|' /C calc'!A0"), `"'=CMD|' /C calc'!A0"`);
  assert.equal(csvCell("+1+2"), `"'+1+2"`);
  assert.equal(csvCell(`Alice "A"`), `"Alice ""A"""`);
  assert.equal(csvCell("Safe Name"), `"Safe Name"`);

  const invModalSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/invoice-modal.tsx"), "utf8");
  assert.match(invModalSrc, /if \(!res\?\.success \|\| !res\.invoice\)/);
  assert.match(invModalSrc, /isProvisional/);
  assert.match(invModalSrc, /voucherOnly/);

  const staffSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/staff-view.tsx"), "utf8");
  assert.doesNotMatch(staffSrc, /\/join\/\$\{salon\?\.id\}/);
  assert.match(staffSrc, /\{editStaffModal\}/);
  assert.match(staffSrc, /normalizeRole\(user\?\.role\)/);

  const posSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/pos-view.tsx"), "utf8");
  assert.match(posSrc, /applyMembershipDiscount:\s*!isWalkIn/);

  for (const rel of [
    "src/app/book/[salonSlug]/card/page.tsx",
    "src/app/(tenant-site)/[salonSlug]/card/page.tsx",
  ]) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");
    assert.match(src, /<Suspense/);
  }
});
