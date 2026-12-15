import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const srcPath = path.resolve(process.cwd(), "src/lib/staff-attribution.ts");
const tsSource = fs.readFileSync(srcPath, "utf8");
const jsCode = ts.transpileModule(tsSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const mod = { exports: {} };
const fn = new Function("exports", "module", "require", jsCode);
fn(mod.exports, mod, require);
const { computePerStaffInvoiceCredits } = mod.exports;

test("computePerStaffInvoiceCredits attributes multi-stylist combined bill proportionally", () => {
  const staff = [
    { id: "stf_a", name: "Meera Kapoor", commissionRate: 20 },
    { id: "stf_b", name: "Kabir Malhotra", commissionRate: 15 },
    { id: "stf_c", name: "Zoya Khan", commissionRate: 10 },
  ];

  // Combined bill: Cut 800 (Meera), Color 2500 (Kabir), Spa 1200 (Zoya) -> Subtotal 4500, 10% discount -> Grand Total 4050
  const credits = computePerStaffInvoiceCredits(
    staff,
    [
      { id: "srv_1", name: "Classic Haircut", type: "service", price: 800, quantity: 1, staffId: "stf_a", staffName: "Meera Kapoor" },
      { id: "srv_2", name: "Global Color", type: "service", price: 2500, quantity: 1, staffName: "kabir malhotra" },
      { id: "srv_3", name: "Hair Spa", type: "service", price: 1200, quantity: 1, staffId: "stf_c", staffName: "Zoya Khan" },
    ],
    { subtotal: 4500, grandTotal: 4050, fallbackStaffId: "stf_a", fallbackStaffName: "Meera Kapoor" }
  );

  assert.deepEqual(credits.get("stf_a"), { revenue: 720, servicesCount: 1 });
  assert.deepEqual(credits.get("stf_b"), { revenue: 2250, servicesCount: 1 });
  assert.deepEqual(credits.get("stf_c"), { revenue: 1080, servicesCount: 1 });
});

test("computePerStaffInvoiceCredits splits multi-stylist item staffList without double counting", () => {
  const staff = [
    { id: "stf_a", name: "Meera Kapoor", commissionRate: 20 },
    { id: "stf_b", name: "Kabir Malhotra", commissionRate: 15 },
  ];

  const credits = computePerStaffInvoiceCredits(
    staff,
    [
      {
        id: "srv_combo",
        name: "Keratin Assist",
        type: "service",
        price: 3000,
        quantity: 1,
        staffList: [
          { staffId: "stf_a", staffName: "Meera Kapoor" },
          { staffId: "stf_b", staffName: "Kabir Malhotra" },
        ],
      },
    ],
    { subtotal: 3000, grandTotal: 3000 }
  );

  assert.deepEqual(credits.get("stf_a"), { revenue: 1500, servicesCount: 1 });
  assert.deepEqual(credits.get("stf_b"), { revenue: 1500, servicesCount: 1 });
});
