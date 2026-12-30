# RancangLoka LokaMedia + LokaBridge Chrome Extension

Chrome MV3 extension with two side-panel workspaces:

- **Buat Artikel** — alur utama untuk mengisi brief, menempel dan memeriksa naskah, menyiapkan gambar, lalu mengirimnya sebagai draft.
- **Media & Gambar** — antrean gambar dan alat operasional media; detail teknis ada di bagian lanjutan.

## Article workflow

1. Build an editorial brief in LokaBridge Studio.
2. Pilih kategori artikel, lalu salin prompt yang sudah memuat topik, keyword, dan gaya editorial RancangLoka terbaru ke ChatGPT atau Gemini.
3. Minta AI mengembalikan artikel dan lima slot visual: satu cover, tiga inline, dan satu object-first. Tempel JSON ke Studio, periksa validasinya, lalu baca preview artikel serta ringkasan editorial. Langkah Gambar terbuka setelah Gate A lolos dan kamu menekan tombol lanjut.
4. Buka tab Gambar. Untuk setiap slot, salin prompt lalu buat gambarnya di ChatGPT. Tekan Fetch gambar untuk mengambil hasil terbaru dari tab ChatGPT, atau klik kanan gambar pilihan → Copy image lalu pilih Tempel gambar. Kedua cara mengirim gambar langsung ke slot tanpa memilih atau mengunggah file dari komputer.
5. Kirim paket artikel beserta media ke endpoint import RancangLoka.
6. Periksa draft dan media yang sudah di-stage di dashboard RancangLoka.

The server remains authoritative for import status and receipts. Article ingestion is designed to create a held draft; it does not publish the article.

## Backend and authentication

- Configure the backend URL and device token in the extension's settings.
- Local development may use the loopback-only tokenless mode.
- Staging and production requests require a device token.
- The Studio and media workspace use the same configured backend URL and token.
- Do not copy production tokens into screenshots, logs, or issue reports.

## Version snapshot

- Extension manifest: `0.1.36`
- LokaMedia protocol: `1`
- LokaBridge Studio prompt/API contract: `1.2.0`
- State audit: 2026-12-02

The source currently contains both the newer durable media-job API and the LokaBridge article-import API. Keep their responsibilities distinct: media jobs fulfill server-created visual slots; Bridge import submits and tracks article packages.

## Current integration blocker (2026-12-02)

The Cloudflare D1 databases and R2 buckets exist, and both databases report no pending Wrangler migrations. An unauthenticated production GET to `/api/internal/v1/bridge/context` returned HTTP 500. Worker tail identified the runtime exception: Astro's adapter calls `env.ASSETS.fetch()`, but `env.ASSETS` was undefined in the deployed Worker. The local Wrangler config now declares the `ASSETS` binding for both production and staging; Wrangler's staging dry-run confirms that binding is present. This source correction has **not** been deployed.

The configured `staging.rancangloka.com` host did not resolve during the audit. The staging config now enables a Workers.dev route so a reachable staging URL can be established on a later staging deployment. The Bridge backend service and routes remain untracked in the local working tree, so the deployed Bridge source still needs to be reconciled.

Treat Cloudflare integration as **not yet accepted** until the corrected Worker and Bridge source are deployed to staging and one complete draft—with cover and inline media—can be read back in the RancangLoka dashboard.

## Loading the unpacked extension

In Chrome, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select this directory:

`extensions/lokamedia`
