/**
 * Official Saudi ZATCA Phase-1 E-Invoicing TLV Base64 QR Encoder & Decoder.
 * Zero dependencies · Works in Browser, Node.js, and Cloudflare Workers/Edge.
 * Uses UTF-8 byte lengths (TextEncoder) so Arabic seller names encode with
 * 100% byte accuracy for official ZATCA Fatoora QR scanner apps.
 *
 * Extracted from BillCraft Invoice Studio: https://billcraft-app.pages.dev/
 */

export interface ZatcaPayload {
  /** Tag 1: Seller's name (Arabic and/or English) */
  sellerName: string;
  /** Tag 2: Seller's 15-digit VAT registration number (starts and ends with 3) */
  vatNumber: string;
  /** Tag 3: ISO 8601 UTC timestamp (e.g. 2026-11-26T12:00:00Z) */
  timestampIso: string;
  /** Tag 4: Invoice total including VAT (e.g. "1150.00") */
  invoiceTotal: string;
  /** Tag 5: Total VAT amount (e.g. "150.00") */
  vatTotal: string;
}

export interface ZatcaValidationResult {
  valid: boolean;
  errors: string[];
}

function clampUtf8Bytes(bytes: Uint8Array, maxBytes = 255): Uint8Array {
  if (bytes.length <= maxBytes) return bytes;
  let end = maxBytes;
  // Walk back past UTF-8 continuation bytes (10xxxxxx) so we never split a multi-byte character
  while (end > 0 && (bytes[end] & 0xc0) === 0x80) {
    end -= 1;
  }
  return bytes.slice(0, end);
}

export function encodeTlvField(tag: number, value: string): Uint8Array {
  const encoder = new TextEncoder();
  const valueBytes = clampUtf8Bytes(encoder.encode(value), 255);
  const out = new Uint8Array(2 + valueBytes.length);
  out[0] = tag & 0xff;
  out[1] = valueBytes.length & 0xff;
  out.set(valueBytes, 2);
  return out;
}

function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

/**
 * Validates a ZATCA Phase-1 payload before encoding.
 */
export function validateZatcaPayload(payload: ZatcaPayload): ZatcaValidationResult {
  const errors: string[] = [];
  if (!payload.sellerName?.trim()) errors.push("sellerName is required");
  if (!/^3\d{13}3$/.test(payload.vatNumber?.trim() || "")) {
    errors.push("vatNumber should be a 15-digit KSA VAT number starting and ending with 3");
  }
  if (!payload.timestampIso?.trim() || Number.isNaN(Date.parse(payload.timestampIso))) {
    errors.push("timestampIso must be a valid ISO-8601 date string");
  }
  if (!/^\d+(\.\d{1,2})?$/.test(payload.invoiceTotal?.trim() || "")) {
    errors.push("invoiceTotal must be a non-negative decimal string (e.g. '1150.00')");
  }
  if (!/^\d+(\.\d{1,2})?$/.test(payload.vatTotal?.trim() || "")) {
    errors.push("vatTotal must be a non-negative decimal string (e.g. '150.00')");
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Encodes a ZATCA Phase-1 invoice payload into a Fatoora-compatible TLV Base64 string.
 */
export function encodeZatcaBase64(payload: ZatcaPayload): string {
  const fields = [
    encodeTlvField(1, payload.sellerName.trim() || "Seller"),
    encodeTlvField(2, payload.vatNumber.trim() || "300000000000003"),
    encodeTlvField(3, payload.timestampIso.trim()),
    encodeTlvField(4, payload.invoiceTotal.trim()),
    encodeTlvField(5, payload.vatTotal.trim()),
  ];

  const totalLen = fields.reduce((acc, f) => acc + f.length, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const field of fields) {
    merged.set(field, offset);
    offset += field.length;
  }
  return uint8ToBase64(merged);
}

/**
 * Decodes a ZATCA Phase-1 TLV Base64 QR string back into its Tag -> UTF-8 string map.
 */
export function decodeZatcaBase64(b64: string): Record<number, string> {
  const bytes = base64ToUint8(b64);
  const decoder = new TextDecoder("utf-8");
  const result: Record<number, string> = {};
  let i = 0;
  while (i + 2 <= bytes.length) {
    const tag = bytes[i];
    const len = bytes[i + 1];
    if (i + 2 + len > bytes.length) break;
    const slice = bytes.slice(i + 2, i + 2 + len);
    result[tag] = decoder.decode(slice);
    i += 2 + len;
  }
  return result;
}
