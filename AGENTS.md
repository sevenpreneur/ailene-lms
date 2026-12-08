# Ailene AI Learn — Agent Instructions

## Project Overview

Ailene AI Learn (kode suffix `AILN`) adalah aplikasi Next.js untuk program AI adoption — lesson journeys, quiz, pre-assessment, live session, leaderboard, plus dashboard khusus untuk role Champion dan Sponsor. Satu codebase, dua subdomain via rewrites di `next.config.mts`:

| Subdomain          | Route Group | Isi                                                    |
| ------------------- | ----------- | ------------------------------------------------------- |
| `lms.ailene.id`     | `(lms)`     | Aplikasi utama — auth, student/champion/sponsor pages   |
| `gateway.ailene.id` | `(gateway)` | Kosong untuk sekarang — dulu isinya tRPC API + QStash callback, sudah dihapus, tinggal jadi tempat Route Handler REST ke `ailene-lms-backend` kalau nanti dibutuhkan |

> **Catatan historis:** repo ini adalah hasil split dari monorepo multi-platform "Sevenpreneur" (lihat commit `Migrate hardcoded domain from sevenpreneur.com to ailene.id`, `Rename ailene route group to lms`). Beberapa sisa penamaan lama masih ada tapi murni kosmetik, bukan indikasi bahwa platform lain masih hidup di sini: `package.json` masih bernama `"sevenpreneur"`, Tailwind color token di `globals.css` masih pakai prefix `--color-sevenpreneur-*`, dan ada satu komponen nyasar `PageContainerSVP.tsx`. Jangan bikin fitur baru dengan asumsi ada platform `www`/`admin`/`agora` — di repo ini cuma ada `lms` dan `gateway`.

## Dev Commands

```bash
npm run dev       # Start dengan HTTPS (wajib — pakai --experimental-https)
npm run build     # next build
npm run lint      # ESLint check
```

> Dev server **wajib** pakai HTTPS. Google OAuth dan subdomain rewrites butuh ini.

## Architecture

### Routing

Subdomain routing ditangani sepenuhnya di `next.config.mts` via rewrites — request ke `lms.ailene.id/*` di-rewrite ke `/lms/*`, `gateway.ailene.id/*` ke `/gateway/*` (sama untuk padanan lokal `*.example.com`, ngrok, dan Vercel preview). Semua navigasi internal (`<Link>`, `router.push`, `redirect()`) pakai path publik tanpa prefix route group (mis. `/auth/login`, bukan `/lms/auth/login`). Jangan pernah hardcode subdomain URL.

### Business Data — Mock (`src/mock-data/`)

Prisma dan tRPC sudah **dihapus sepenuhnya** dari repo ini — akan digantikan endpoint dari `ailene-lms-backend` (Java/Spring) begitu tersedia. Sampai saat itu, semua data bisnis AI-learning (level, XP, quiz, submission, dashboard champion/student/sponsor, ROI, dst.) di-hardcode di `src/mock-data/`, dipisah per fitur/persona:

- `types.ts` — tipe shared (`AilMemberMock`, `LevelMock`, `ChapterMock`, dll.)
- `utils.ts` — helper (date generator relatif ke `dayjs()`, formatter angka)
- `shared.ts` — lintas role: levels, chapters, categories, `getAilMemberMock()`, `getAnnouncementMock()`, dll.
- `champion.ts`, `student.ts`, `sponsor.ts` — data per persona

Pola pemanggilan: fungsi sinkron biasa (`get<Noun>Mock(input?)`), bukan `useQuery` — tidak ada network call, jadi tidak perlu loading/error state. Import langsung dari file spesifik (`@/mock-data/champion`, dst.), tidak ada barrel `index.ts`.

**Mutasi (submit quiz, assign tugas, review, dll.) di-nonaktifkan** — bukan disimulasikan sukses. Titik mutasi pakai `DisabledActionButtonAILN` (`src/components/buttons/DisabledActionButtonAILN.tsx`), varian `ButtonAILN` yang selalu `disabled` dan menampilkan toast info kalau di-klik. Ganti balik ke `ButtonAILN` + endpoint asli begitu backend Java-nya siap.

Repo ini **khusus frontend**. Logika bisnis (skoring, kalkulasi, agregasi) adalah tanggung jawab `ailene-lms-backend` — jangan hitung ulang di sini, konsumsi hasilnya dari endpoint. `src/lib/pre-assessment-report.ts` dulu menghitung skor pillar pre-assessment di client; sudah dihapus setelah `POST /api/v1/pre-assessment/score` mengembalikan angka yang sama. Yang boleh tinggal di FE cuma presentasi murni — mis. `tone` warna pillar yang diturunkan dari `score`.

### Authentication

Token-based (bukan NextAuth), lewat backend Go v2 di `../ailene-lms-apis` — lihat `src/apis/auth.ts`'s `checkSession()`. Semua auth memakai `/api/v2/auth/*` dan `callApi(..., { backend: "lms" })` ke `LMS_BASE_URL`. Session token & role-per-project (`project_access`) berasal dari situ, identitas user selalu real (tidak di-mock). Payload backend mengembalikan `token` juga saat check-session; `checkSession()` hanya meneruskan `user` dan `project_access` ke UI supaya JWT tidak terserialisasi ke Client Component.

Lupa password di `/auth/forget-password`; tautan email membuka `/reset-password/[session_id]` (NanoID 32 karakter). Halaman reset memeriksa link lewat API sebelum menampilkan form. Submit browser lewat Route Handler `/api/auth/forget-password` dan `/api/auth/reset-password`, lalu `src/apis/auth.ts` mengirim bearer `CLIENT_SECRET` dari server. Reset berhasil mengakhiri sesi di backend dan menghapus cookie lokal. Kontrak: `../ailene-lms-apis/docs/api/auth.md`.

Cookie session: `SESSION_COOKIE_NAME` (`session_token_ailene_lms`, di `src/lib/constants.ts`) dipakai untuk Google login lewat `ailene-lms-backend`. Sinkronisasi cookie lintas-app dengan ailene-os (domain, dst.) belum di-handle, diabaikan dulu untuk sekarang.

### API Layer — External (`src/apis/`)

Untuk komunikasi ke `ailene-lms-backend` (Java/Spring — akan menggantikan business logic yang sekarang di-mock), jangan `fetch` langsung dari component atau route handler. Ikuti pola ini:

- `src/apis/api.ts` — `callApi()`, thin fetch wrapper dengan envelope typing (`ApiEnvelope<T>`). Default memakai `BASE_URL` untuk endpoint bisnis v1; opsi `backend: "lms"` memakai `LMS_BASE_URL` untuk endpoint v2 yang sudah dimigrasikan (saat ini auth). Jangan mengubah semua endpoint v1 ke v2 sekaligus; jangan bikin wrapper fetch baru — reuse ini.
- `src/apis/<resource>.ts` (mis. `auth.ts`) — satu file per resource, isi function-function yang manggil `callApi()`. File-file ini `import "server-only"` tapi **bukan** `"use server"` — jadi bisa dipanggil dari Server Component, Route Handler, maupun Server Action.
- Endpoint yang belum punya auth per-user (mis. login) di-gate backend pakai static bearer `CLIENT_SECRET` (satu secret yang sama untuk semua client, dicek sebelum backend tahu siapa user-nya — lihat `docs/auth.md` di `ailene-lms-backend`). Pola-nya: lewatin `token: process.env.CLIENT_SECRET` ke `callApi()`, contoh di `src/apis/auth.ts`. Cek dokumentasi backend (`ailene-lms-backend/docs/<area>.md`) tiap kali nambah endpoint baru — request/response shape & auth gate bisa beda per endpoint.
- Client Component yang butuh manggil ini dari browser: pakai Route Handler di `src/app/(<group>)/<subdomain>/api/...` (contoh: `src/app/(lms)/lms/api/auth/callback/google/route.ts`), bukan Server Action — path ini di-rewrite jadi `/api/...` di subdomain yang bersangkutan (lihat `next.config.mts`). Kalau logic-nya cukup dipanggil dari Server Component (redirect, dsb), `src/lib/actions.ts` (`"use server"`) boleh dipakai sebagai wrapper tipis ke `src/apis/*`.

> **Catatan:** Prisma, Supabase (Postgres dan Storage — file sekarang di Cloudflare R2), QStash, dan OpenAI sudah dihapus bareng tRPC. Route callback QStash di subdomain `gateway` juga sudah dihapus — subdomain itu kosong untuk sekarang.

## Component Conventions

### Naming Suffix

| Suffix          | Dipakai di      | Contoh                             |
| --------------- | --------------- | ----------------------------------- |
| `App*` (prefix) | Lintas komponen | `AppButton`, `AppModal`             |
| `*AILN`         | Semua fitur app | `LeaderboardAILN`, `QuizCardAILN`   |

> `*AILN` adalah satu-satunya suffix platform-spesifik yang aktif dipakai di repo ini (ada satu sisa `PageContainerSVP.tsx` dari sebelum split — jangan dijadikan acuan pola).

### Folder Structure

Komponen diorganisir berdasarkan purpose di `src/components/`:

| Folder         | Isi                                                    |
| -------------- | ------------------------------------------------------- |
| `ui/`          | Primitive shadcn/ui components                          |
| `banners/`     | Banner section di dalam halaman (bukan hero)             |
| `buttons/`     | Button variants                                          |
| `cards/`       | Card-shaped UI blocks                                    |
| `charts/`      | Wrapper MUI chart components untuk visualisasi data       |
| `css/`         | CSS Modules untuk styling yang nggak praktis lewat Tailwind |
| `elements/`    | Reusable UI elements — `App*` + platform-spesifik         |
| `fields/`      | Form inputs — rich editor, file upload, select, dll       |
| `forms/`       | Full form layout components                               |
| `heroes/`      | Hero / banner section di atas halaman                      |
| `indexes/`     | List / index page components (tabel, grid listing)        |
| `items/`       | Line-item / list-row components                            |
| `labels/`      | Label, badge, tag components                               |
| `modals/`      | Dialog dan drawer components                                |
| `navigations/` | Nav bars dan sidebars                                        |
| `pages/`       | Full-page layout components (satu per route)                 |
| `pdf/`         | `@react-pdf/renderer` components untuk export PDF (report)   |
| `states/`      | Loading skeletons dan empty states                            |
| `steppers/`    | Multi-step wizard / stepper components                        |
| `titles/`      | Heading / title section components                            |

Saat membuat komponen baru, tentukan dulu folder yang sesuai purpose-nya dan pakai suffix `*AILN` kalau spesifik ke platform ini.

## Library (`src/lib/`)

**Sebelum membuat function baru, selalu cek `src/lib/` dulu** — kemungkinan sudah ada dan bisa direuse. Kalau belum ada dan akan dipakai secara global di banyak tempat, buat di `src/lib/`. Kalau hanya dipakai di satu router/feature, bisa langsung di file tersebut.

File-file penting di `src/lib/`:

| File                        | Purpose                                                          |
| --------------------------- | ------------------------------------------------------------------ |
| `actions.ts`                | Next.js Server Actions (`"use server"`) untuk operasi server        |
| `app-types.ts`               | Shared TypeScript types lintas codebase                             |
| `chapter-evaluation.ts`      | Teks pertanyaan survei chapter (skala 1–5), label pre-test/post-test, pesan terkunci, batas panjang jawaban (presentasi saja) |
| `config.ts`                  | Deployment config — `LOGIN_URL`, program start/end date, org/program name |
| `constants.ts`               | `SESSION_COOKIE_NAME` dan konstanta global lainnya                  |
| `date-time-manipulation.ts`  | Date/time manipulation dan formatting (dayjs)                       |
| `demo-day.ts`                | Juknis Capstone Day (tahap, rubrik, timeline, rundown), batas akhir submission, format nama file, batas tipe/ukuran upload video/PPT/outcome (presentasi saja) |
| `feature-tracking.ts`        | Client-side hook untuk track feature usage                          |
| `guided-use-case.ts`         | Heading/tahap guided use case (student & champion), opsi frekuensi/tipe, contoh isian, validasi link bukti (presentasi saja) |
| `format.ts`                  | Number/score/ukuran file formatting (locale `id-ID`) untuk dashboard laporan dan lampiran |
| `image-compression.ts`       | `compressImage(file)` — kecilkan foto (maks. 1920px, WebP/JPEG) di browser sebelum upload |
| `level-colors.ts`            | Mapping level (`L0`–`L4`) ke warna UI                                |
| `log-error.ts`               | Helper log error yang konsisten (console-only)                      |
| `notifications.ts`           | Ikon + tujuan link per `type` notifikasi (dari `ref_id`) dan label sesi/deadline (presentasi saja) |
| `optional-type.ts`           | TypeScript helper untuk optional/nullable types                     |
| `pre-assessment.ts`          | Label section pre-assessment, batas teks jawaban, tone warna skor 0–100 (presentasi saja) |
| `status_code.ts`             | HTTP status code constants                                           |
| `storage-upload.ts`          | `uploadPublicFile(file, folder)` — minta presigned URL ke backend lalu `PUT` langsung ke Cloudflare R2, mengembalikan URL CDN; daftar `UPLOAD_FOLDERS` |
| `use-unread-notifications.ts` | Hook badge notifikasi di sidebar — refresh saat navigasi & tab kembali aktif, sengaja tanpa polling interval supaya tab idle tidak membangunkan Neon |
| `workflow-map.ts`            | Label isian langkah/status/masukan peta alur kerja, batas 3–8 langkah dan 3 lampiran (tipe file, folder upload), contoh pengisian, langkah awal draft, pesan error backend dalam Bahasa Indonesia (presentasi saja) |
| `utils.ts`                   | General utilities — `cn()` class merger, dll                        |

## Styling

### Button

- Semua pemakaian `ButtonAILN` dan wrapper-nya wajib mengikuti warna serta radius dari `variant` dan `size` di `src/components/buttons/ButtonAILN.tsx`.
- Jangan menambahkan atau menimpa warna `bg`, `text`, `border` maupun `rounded` di tempat pemakaian, termasuk state hover/active/disabled dan light/dark. Larangan ini berlaku juga untuk inline `style`, child root saat `asChild`, serta selector parent yang menarget tombol.
- `ButtonAILN` tidak menerima `className` atau `style`. Jika perlu tampilan baru, definisikan di komponen button pusat; jangan membuat layer styling tambahan di caller. Atur posisi dan jarak antar komponen melalui wrapper layout.
- `primary` memakai warna lime; `dark` memakai tampilan primary hitam sebelumnya. Varian `lime`, `forest`, `student`, `champion`, dan `sponsor` sudah dihapus.

### General

- Muat Stack Sans Text dan Stack Sans Headline dari `src/app/fonts/` melalui `next/font/local` di root layout. Sertakan lisensi font; jangan mengembalikan unduhan `next/font/google` saat build karena URL font extensionless bisa menggagalkan Turbopack.

- Tailwind CSS v4 — config di `src/app/globals.css` (bukan `tailwind.config.js`)
- Brand color tokens didefinisikan di sana — masih pakai nama variabel `--color-sevenpreneur-*` (legacy, tetap pakai token yang sudah ada, jangan bikin token baru dengan nama beda untuk warna yang sama)
- Dark mode via `next-themes`
- Font cuma dua, dimuat di `src/app/layout.tsx`: **Stack Sans Text** untuk semua teks (default `font-sans`, weight 400) dan **Stack Sans Headline** untuk heading. `h1`–`h6` otomatis pakai Headline; teks display yang bukan tag heading (angka besar, judul `text-xl`+) pakai class `font-headline`. Weight maksimal `font-medium` (500). Jangan tambah font family lain (termasuk `font-mono`)
- Radius cuma satu: `rounded-lg` (= `--radius`), termasuk varian sisi (`rounded-t-lg`, dst.) dan CSS (`var(--radius)`). `rounded-full` hanya untuk bentuk lingkaran/pill (avatar, dot, badge, progress bar). Jangan pakai `rounded`, `-sm`, `-md`, `-xl`, `-2xl`
- MUI (`@mui/x-charts`) hanya untuk chart components (lihat `src/components/charts/`) — pakai Tailwind + Radix untuk yang lain

## Key Patterns

### Data mutations

Selama business data masih di `src/mock-data/` (belum ada endpoint Java), semua titik mutasi pakai `DisabledActionButtonAILN` — bukan `useMutation` beneran:

```tsx
<DisabledActionButtonAILN type="button" variant="primary">
  Kirim
</DisabledActionButtonAILN>
```

Input form tetap interaktif, cuma submit-nya yang nonaktif. Begitu endpoint `ailene-lms-backend` untuk aksi tsb. sudah ada, ganti balik ke `ButtonAILN` + call ke `src/apis/*`.

### File uploads

- Upload lewat `uploadPublicFile(file, folder)` di `src/lib/storage-upload.ts`: browser minta presigned URL ke Route Handler `/api/storage/upload-url` → `src/apis/storage.ts` → `POST /api/v2/storage/upload-url` di `ailene-lms-apis`, lalu `PUT` file langsung ke Cloudflare R2. Kontrak + aturan per folder (ekstensi, ukuran maks.): `../ailene-lms-apis/docs/api/storage.md`.
- Folder baru harus ditambahkan di backend (`internal/storage/service/upload_service.go`) dan di `UPLOAD_FOLDERS` sekaligus. Batas di file picker FE wajib sama dengan aturan backend.
- Yang disimpan ke endpoint pemilik data adalah `public_url` (`https://cdn.sevenpreneur.com/ailene/<folder>/...`), bukan `upload_url`.
- Bucket R2 dipakai bareng app Sevenpreneur lain, jadi upload dari browser butuh origin LMS terdaftar di CORS bucket (diatur di Cloudflare).
- Aset statis hardcode (ilustrasi, avatar default, logo) pakai `https://cdn.sevenpreneur.com/<key>` — jangan pakai URL `*.supabase.co` lagi.

### Date & Time

- **Semua operasi tanggal dan waktu wajib pakai `dayjs`** — jangan pakai native `Date` untuk manipulasi/formatting
- Helper umum tersedia di `src/lib/date-time-manipulation.ts` — cek dulu sebelum bikin baru
- Untuk timezone, parsing, dan formatting konsisten, selalu lewat dayjs (`dayjs()`, `dayjs.utc()`, `dayjs.tz()`)

## What to Avoid

- Jangan pakai `fetch` langsung — komunikasi ke `ailene-lms-backend` lewat `src/apis/`, business data sementara dari `src/mock-data/`
- Jangan hardcode subdomain URL — routing internal path-based
- Jangan simulasikan mutasi sukses (toast sukses, redirect seolah-olah tersimpan) — pakai `DisabledActionButtonAILN`, biarkan gagal secara eksplisit
- Jangan tambah Prisma, tRPC, atau raw SQL lagi — semuanya sudah dihapus, business logic backend akan jadi tanggung jawab `ailene-lms-backend` (Java)
- Jangan simpan secrets di kode — semua keys di `.env`
- Jangan pakai MUI untuk layout/UI di luar chart components
- Jangan asumsikan ada route group/platform lain (`www`/`admin`/`agora`) — repo ini cuma `(lms)` dan `(gateway)`

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
