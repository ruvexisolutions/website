import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

function loadTsModule(relPath) {
  const absPath = path.resolve(process.cwd(), relPath);
  const tsSource = fs.readFileSync(absPath, "utf8");
  const jsCode = ts.transpileModule(tsSource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function("exports", "module", "require", jsCode);
  fn(mod.exports, mod, require);
  return mod.exports;
}

const {
  toLocalIsoDate,
  parseTimeToMinutes,
  parseTimingWindow,
  evaluateBookingSlotAvailability,
} = loadTsModule("src/lib/booking-slots.ts");

const {
  classifyFaceShapeFromRatios,
  analyzeFaceOnDevice,
} = loadTsModule("src/lib/face-landmarker.ts");

const { mergeStyleStudioPreferenceNote } = loadTsModule("src/lib/style-studio-notes.ts");

test("booking-slots filters past slots today, outside timing hours, and conflicting bookings", () => {
  assert.equal(toLocalIsoDate(new Date(2026, 11, 16, 0, 15)), "2026-12-16");
  assert.equal(parseTimeToMinutes("02:30 PM"), 14 * 60 + 30);

  const win = parseTimingWindow("10:00 AM - 07:30 PM");
  assert.deepEqual(win, { openMinutes: 600, closeMinutes: 19 * 60 + 30 });
  assert.equal(parseTimingWindow("Open Daily"), null);

  // At 12:15 PM today, 11:30 AM and 12:30 PM (within 15 min buffer) are past; 01:30 PM is open
  const pastSlot = evaluateBookingSlotAvailability({
    slotLabel: "11:30 AM",
    selectedDateIso: "2026-12-16",
    todayIso: "2026-12-16",
    nowMinutes: 12 * 60 + 15,
    durationMinutes: 45,
    bookedSlots: [],
    chairLimit: 4,
    selectedStaffId: "any",
    staff: [{ id: "st_1", name: "Meera" }],
    salonTiming: "10:00 AM - 07:30 PM",
  });
  assert.deepEqual(pastSlot, { disabled: true, reason: "past" });

  // 07:15 PM + 45m ends at 08:00 PM -> past 07:30 PM close -> outside_hours
  const afterClose = evaluateBookingSlotAvailability({
    slotLabel: "07:15 PM",
    selectedDateIso: "2026-12-17",
    todayIso: "2026-12-16",
    nowMinutes: 12 * 60 + 15,
    durationMinutes: 45,
    bookedSlots: [],
    chairLimit: 4,
    selectedStaffId: "any",
    staff: [{ id: "st_1", name: "Meera" }],
    salonTiming: "10:00 AM - 07:30 PM",
  });
  assert.deepEqual(afterClose, { disabled: true, reason: "outside_hours" });

  // Booked slot for selected staff on tomorrow -> booked
  const booked = evaluateBookingSlotAvailability({
    slotLabel: "02:30 PM",
    selectedDateIso: "2026-12-17",
    todayIso: "2026-12-16",
    nowMinutes: 12 * 60 + 15,
    durationMinutes: 45,
    bookedSlots: [{ staffId: "st_1", startTime: "14:15", endTime: "15:00" }],
    chairLimit: 4,
    selectedStaffId: "st_1",
    staff: [{ id: "st_1", name: "Meera" }],
    salonTiming: "10:00 AM - 07:30 PM",
  });
  assert.deepEqual(booked, { disabled: true, reason: "booked" });

  const openSlot = evaluateBookingSlotAvailability({
    slotLabel: "04:45 PM",
    selectedDateIso: "2026-12-17",
    todayIso: "2026-12-16",
    nowMinutes: 12 * 60 + 15,
    durationMinutes: 45,
    bookedSlots: [{ staffId: "st_1", startTime: "14:15", endTime: "15:00" }],
    chairLimit: 4,
    selectedStaffId: "st_1",
    staff: [{ id: "st_1", name: "Meera" }],
    salonTiming: "10:00 AM - 07:30 PM",
  });
  assert.deepEqual(openSlot, { disabled: false });
});

test("face-landmarker fails closed without MediaPipe and validates single-face geometry", async () => {
  const makeCanvas = (w = 300, h = 300, lumaByte = 128) => ({
    width: w,
    height: h,
    getContext: () => ({
      getImageData: () => ({ data: new Uint8ClampedArray(160 * 160 * 4).fill(lumaByte) }),
    }),
  });

  const unavailable = await analyzeFaceOnDevice(makeCanvas(), null);
  assert.equal(unavailable.ok, false);
  assert.equal(unavailable.modelUnavailable, true);
  assert.equal(unavailable.estimatedShape, undefined);

  const tooDark = await analyzeFaceOnDevice(makeCanvas(300, 300, 10), { detect: () => ({ faceLandmarks: [] }) });
  assert.equal(tooDark.ok, false);
  assert.equal(tooDark.lightingOk, false);

  const multiFace = await analyzeFaceOnDevice(makeCanvas(), { detect: () => ({ faceLandmarks: [[], []] }) });
  assert.equal(multiFace.ok, false);
  assert.equal(multiFace.faceCount, 2);

  const validLm = new Array(468).fill({ x: 0.5, y: 0.5 });
  validLm[10] = { x: 0.5, y: 0.08 };
  validLm[152] = { x: 0.5, y: 0.88 };
  validLm[234] = { x: 0.25, y: 0.5 };
  validLm[454] = { x: 0.75, y: 0.5 };
  validLm[172] = { x: 0.3, y: 0.72 };
  validLm[397] = { x: 0.7, y: 0.72 };
  validLm[103] = { x: 0.28, y: 0.25 };
  validLm[332] = { x: 0.72, y: 0.25 };

  const valid = await analyzeFaceOnDevice(makeCanvas(), { detect: () => ({ faceLandmarks: [validLm] }) });
  assert.equal(valid.ok, true);
  assert.equal(valid.estimatedShape, "oblong");
  assert.equal(
    classifyFaceShapeFromRatios({
      face_length_to_width: 1.05,
      jaw_to_cheekbone_ratio: 0.85,
      forehead_to_cheekbone_ratio: 0.88,
    }),
    "round"
  );
});

test("mergeStyleStudioPreferenceNote attaches text-only tag and strips cleanly when sharing disabled", () => {
  const attached = mergeStyleStudioPreferenceNote("Sensitive scalp", {
    hairstyleId: "BobCut",
    hairstyleName: "Classic Jaw-Skimming Bob",
    hairColor: "Espresso",
    customerNote: "Keep collar length",
    shareWithStylist: true,
  });
  assert.equal(
    attached,
    "Sensitive scalp\n[AI Style Studio Preference] Style: Classic Jaw-Skimming Bob | Colour: Espresso | Note: Keep collar length"
  );

  const stripped = mergeStyleStudioPreferenceNote(attached, {
    hairstyleId: "BobCut",
    hairstyleName: "Classic Jaw-Skimming Bob",
    customerNote: "",
    shareWithStylist: false,
  });
  assert.equal(stripped, "Sensitive scalp");
});
