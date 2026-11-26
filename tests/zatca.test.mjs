import assert from "node:assert/strict";
import {
  encodeTlvField,
  encodeZatcaBase64,
  decodeZatcaBase64,
  validateZatcaPayload,
} from "../dist/index.mjs";

// 1. Official ZATCA Phase-1 English vector round-trip
const officialVector = {
  sellerName: "Bobs Records",
  vatNumber: "310122393500003",
  timestampIso: "2022-04-25T15:30:00Z",
  invoiceTotal: "1000.00",
  vatTotal: "150.00",
};
const officialB64 = encodeZatcaBase64(officialVector);
assert.equal(
  officialB64,
  "AQxCb2JzIFJlY29yZHMCDzMxMDEyMjM5MzUwMDAwMwMUMjAyMi0wNC0yNVQxNTozMDowMFoEBzEwMDAuMDAFBjE1MC4wMA==",
  "Must match exact official ZATCA Phase-1 Base64 vector"
);
console.log("[PASS] Official ZATCA Phase-1 Vector:", officialB64);

// 2. Bilingual Arabic + English UTF-8 byte-length accuracy (fixes classic JS string.length bug)
const arabicPayload = {
  sellerName: "استوديو كود كيت للتقنية · CodeKit Studio",
  vatNumber: "310482910400003",
  timestampIso: "2026-11-26T12:00:00Z",
  invoiceTotal: "12017.50",
  vatTotal: "1567.50",
};
const tlv1 = encodeTlvField(1, arabicPayload.sellerName);
assert.ok(
  tlv1[1] > arabicPayload.sellerName.length,
  "UTF-8 byte length for Arabic must exceed JS UTF-16 string.length"
);
const arabicB64 = encodeZatcaBase64(arabicPayload);
const decoded = decodeZatcaBase64(arabicB64);
assert.equal(decoded[1], arabicPayload.sellerName);
assert.equal(decoded[2], arabicPayload.vatNumber);
assert.equal(decoded[3], arabicPayload.timestampIso);
assert.equal(decoded[4], arabicPayload.invoiceTotal);
assert.equal(decoded[5], arabicPayload.vatTotal);
console.log("[PASS] Arabic UTF-8 Byte-Exact Round-Trip:", decoded[1]);

// 3. Safe 255-byte UTF-8 boundary clamping (never splits a multi-byte Arabic character)
const longArabic = "شركة ".repeat(80);
const clamped = encodeTlvField(1, longArabic);
assert.ok(clamped[1] <= 255, "Clamped byte length must be <= 255");
const decodedLong = new TextDecoder("utf-8", { fatal: true }).decode(clamped.slice(2));
assert.ok(decodedLong.length > 0, "Clamped Arabic string must remain valid UTF-8");
console.log("[PASS] 255-byte UTF-8 boundary clamp valid:", clamped[1], "bytes");

// 4. Payload validator checks
assert.equal(validateZatcaPayload(arabicPayload).valid, true);
const bad = validateZatcaPayload({
  sellerName: "",
  vatNumber: "12345",
  timestampIso: "not-a-date",
  invoiceTotal: "-10",
  vatTotal: "abc",
});
assert.equal(bad.valid, false);
assert.equal(bad.errors.length, 5);
console.log("[PASS] Validator caught all 5 invalid payload fields cleanly!");
