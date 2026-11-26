# zatca-tlv-qr-ts

![BillCraft Invoice, Quote & ZATCA QR Studio Preview](assets/preview-billcraft.png)

[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-10B981?style=flat-square)](#)
[![TypeScript + ESM](https://img.shields.io/badge/TypeScript-ESM-2563EB?style=flat-square)](#)
[![Browser + Node + Edge](https://img.shields.io/badge/Runtime-Browser%20%7C%20Node%20%7C%20Edge-0F172A?style=flat-square)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-0F172A?style=flat-square)](LICENSE)

**Zero-dependency Saudi ZATCA Phase-1 (Fatoora) TLV Base64 QR encoder, decoder, and validator in pure TypeScript/ESM — fixing the Arabic UTF-8 byte-length bug across Browser, Node.js, and Edge runtimes.**

---

## Why This Exists (The Arabic UTF-8 TLV Bug)

ZATCA Phase-1 e-invoicing QR codes encode 5 fields in binary **Tag–Length–Value (TLV)** format, then convert the merged byte array to Base64:

| Tag | Field | Example |
|---:|---|---|
| `1` | Seller Name (UTF-8) | `استوديو كود كيت · CodeKit Studio` |
| `2` | 15-Digit VAT Registration Number | `310482910400003` |
| `3` | ISO-8601 UTC Timestamp | `2026-11-26T12:00:00Z` |
| `4` | Invoice Total (incl. VAT) | `12017.50` |
| `5` | VAT Amount | `1567.50` |

Many naive JS snippets write `value.length` as the TLV length byte. For English ASCII text, character count equals byte count — so it looks fine in testing. The moment an **Arabic seller name** is entered (2 bytes per Arabic character in UTF-8), `value.length` writes half the true byte length, corrupting every tag that follows and causing the official **ZATCA Fatoora scanner** to reject the invoice.

`zatca-tlv-qr-ts` encodes every field via standard `TextEncoder` UTF-8 bytes, clamps safely to the 255-byte single-byte TLV boundary without splitting multi-byte UTF-8 characters, and works identically in **Next.js client components, Node.js APIs, and Cloudflare Workers** with zero external packages.

---

## Quick Start

Copy `src/index.ts` (TypeScript) or `dist/index.mjs` (ESM JavaScript) straight into your project:

```ts
import {
  encodeZatcaBase64,
  decodeZatcaBase64,
  validateZatcaPayload,
} from "./src/index";

const payload = {
  sellerName: "استوديو كود كيت للتقنية · CodeKit Studio",
  vatNumber: "310482910400003",
  timestampIso: "2026-11-26T12:00:00Z",
  invoiceTotal: "12017.50",
  vatTotal: "1567.50",
};

const check = validateZatcaPayload(payload);
if (!check.valid) throw new Error(check.errors.join(", "));

// Pass this Base64 string to any QR canvas/SVG renderer (e.g. qrcode)
const qrBase64 = encodeZatcaBase64(payload);

// Verify round-trip byte accuracy
const decoded = decodeZatcaBase64(qrBase64);
console.log(decoded[1]); // "استوديو كود كيت للتقنية · CodeKit Studio"
```

### Run the Built-In Unit Tests (Node 18+, Zero `npm install` Needed)

```bash
npm test
```

Tests verify the official ZATCA Phase-1 Base64 vector (`Bobs Records`), bilingual Arabic UTF-8 round-trip byte accuracy, 255-byte UTF-8 boundary clamping, and payload validation.

---

## Need a Complete Browser-Local Invoice, Quote & Client CRM Studio?

This encoder is extracted directly from **[BillCraft](https://billcraft-app.pages.dev/)** — our 100% browser-local Next.js 15 & React 19 invoicing studio that runs with **$0/month server hosting cost** (deploy straight to Cloudflare Pages, Vercel, or Netlify).

| Feature | `zatca-tlv-qr-ts` (This Repo — MIT) | [**BillCraft Complete Studio**](https://www.codester.com/items/76658/billcraft-invoice-and-quote-studio-with-zatca-qr?ref=Ahme3d) *($40 one-time)* |
|---|:---:|:---:|
| ZATCA Phase-1 UTF-8 TLV Encoder + Decoder + Tests | ✅ | ✅ |
| Live Interactive Invoice, Quote & Receipt Builder (Next.js 15 + React 19) | — | ✅ |
| Crisp A4 Vector PDF Export + Digital Signatures + Print Templates | — | ✅ |
| 1-Click Quote → Invoice Conversion + Client CRM Vault + CSV/JSON Backup | — | ✅ |
| Regional Tax Presets (US Sales Tax, UK/EU VAT, UAE 5%, KSA 15%, Egypt 14%) | — | ✅ |
| Bilingual English LTR + Arabic RTL + Light/Dark Themes + AdSense Slots | — | ✅ |
| 88-File Clean Source Code + Setup Manual PDF | — | ✅ |

- **Try BillCraft Free in Your Browser:** [https://billcraft-app.pages.dev/](https://billcraft-app.pages.dev/)
- **Download Complete BillCraft Source Code on Codester ($40 one-time):** [https://www.codester.com/items/76658/billcraft-invoice-and-quote-studio-with-zatca-qr?ref=Ahme3d](https://www.codester.com/items/76658/billcraft-invoice-and-quote-studio-with-zatca-qr?ref=Ahme3d)
- **More from [CodeKit Studio](https://codekit-studio.pages.dev/):** [Voltura Shopify OS 2.0 Theme](https://voltura-theme.pages.dev/) · [Qafila Luxury Shopify Theme](https://qafila-theme.pages.dev/) · [Saffra WooCommerce 9.x FSE Block Theme](https://saffra-theme.pages.dev/)

---

## License

MIT © [CodeKit Studio](https://codekit-studio.pages.dev/). Star this repo if it saved you from debugging broken Arabic ZATCA QR codes!
