import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const srcPath = path.resolve(process.cwd(), "src/lib/phone-utils.ts");
const tsSource = fs.readFileSync(srcPath, "utf8");
const jsCode = ts.transpileModule(tsSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const mod = { exports: {} };
const fn = new Function("exports", "module", "require", jsCode);
fn(mod.exports, mod, require);

const {
  normalizePhoneDigits,
  phoneMatchKey,
  isPlaceholderCustomerName,
  findCustomerByPhone,
  upsertCustomerList,
} = mod.exports;

test("phoneMatchKey canonicalizes formatted, prefixed, and bare numbers identically", () => {
  assert.equal(phoneMatchKey("+91 98765 43210"), "9876543210");
  assert.equal(phoneMatchKey("09876543210"), "9876543210");
  assert.equal(phoneMatchKey("98765-43210"), "9876543210");
  assert.equal(phoneMatchKey("9876543210"), "9876543210");
  assert.equal(normalizePhoneDigits("+91 (987) 654-3210"), "919876543210");
  assert.equal(phoneMatchKey("123"), "");
});

test("isPlaceholderCustomerName filters anonymous/walk-in/block labels", () => {
  assert.equal(isPlaceholderCustomerName("Walk-in Guest"), true);
  assert.equal(isPlaceholderCustomerName("Time Block"), true);
  assert.equal(isPlaceholderCustomerName("  guest "), true);
  assert.equal(isPlaceholderCustomerName("Vaishnav Rao"), false);
});

test("findCustomerByPhone and upsertCustomerList prevent duplicates across formats and reconcile temp IDs", () => {
  const existing = [
    {
      id: "cst_1",
      name: "Vaishnav Rao",
      phone: "+91 98765 43210",
      branchId: "br_1",
      email: "",
      notes: "",
      preferredStaff: "",
      lastService: "",
      lastVisitDate: "",
    },
  ];

  const found = findCustomerByPhone(existing, "09876543210");
  assert.equal(found?.id, "cst_1");

  const dupUpsert = upsertCustomerList(existing, {
    id: "cst_temp_2",
    name: "Vaishnav",
    phone: "9876543210",
    branchId: "br_2",
    email: "v@example.com",
    notes: "Prefers evening slot",
    preferredStaff: "Chethan",
    lastService: "Haircut",
    lastVisitDate: "2026-12-18",
  });
  assert.equal(dupUpsert.created, false);
  assert.equal(dupUpsert.list.length, 1);
  assert.equal(dupUpsert.list[0].id, "cst_1");
  assert.equal(dupUpsert.list[0].email, "v@example.com");

  const serverReconcile = upsertCustomerList(
    [
      {
        id: "cst_temp_99",
        name: "Aanya",
        phone: "9988776655",
      },
      ...dupUpsert.list,
    ],
    {
      id: "cst_backend_99",
      name: "Aanya Verma",
      phone: "+91 99887 76655",
    },
    { replaceId: "cst_temp_99", preferCandidateValues: true }
  );
  assert.equal(serverReconcile.created, false);
  assert.equal(serverReconcile.list.length, 2);
  assert.equal(serverReconcile.list[0].id, "cst_backend_99");
  assert.equal(serverReconcile.list[0].name, "Aanya Verma");
});
