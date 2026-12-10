import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);
dayjs.extend(timezone);

// Panduan teknis Capstone Day AI Fundamentals (presentasi saja). Isi diambil
// dari juknis Sesi 8; ganti dengan data dari ailene-lms-backend begitu
// endpoint capstone tersedia.

export const DEMO_DAY_SUBMISSION_DEADLINE = dayjs.tz(
  "2026-12-08 23:59",
  "Asia/Jakarta",
);

export const DEMO_DAY_FILE_NAME_FORMAT = "Nama_Divisi_Capstone";

export const DEMO_DAY_FACTS = [
  { label: "Hari H", value: "11 Desember 2026" },
  { label: "Peserta", value: "40 orang, individu" },
  { label: "Finalis", value: "8 orang" },
  { label: "Durasi final", value: "3 jam" },
];

export const DEMO_DAY_STAGES = [
  {
    tag: "Tahap 1 · 27 Nov s.d. 10 Des",
    title: "Penyisihan",
    desc: "Diikuti 40 peserta secara individu",
    steps: [
      "Membuat video demo solusi",
      "Mengumpulkan PPT dan link workflow",
      "Dinilai tim Sevenpreneur",
      "Top 8 terpilih, semua dapat feedback",
    ],
  },
  {
    tag: "Tahap 2 · 11 Desember",
    title: "Final",
    desc: "Diikuti 8 finalis",
    steps: [
      "Finalis diumumkan di awal acara",
      "Presentasi 5 menit per finalis",
      "Tanya jawab 10 menit dengan juri",
      "Juri menetapkan Juara 1, 2, dan 3",
    ],
  },
];

export const DEMO_DAY_DELIVERABLES = [
  {
    title: "Video demo",
    tag: "3 sampai 5 menit",
    desc: "Rekaman layar disertai narasi, dikirim sebagai link Google Drive.",
  },
  {
    title: "PPT",
    tag: "Dipaparkan dalam 5 menit",
    desc: "Dipakai saat final, tanpa revisi setelah batas akhir.",
  },
  {
    title: "Link workflow (outcome)",
    tag: "Dapat dibuka penilai",
    desc: "Agen Copilot, Skill atau Super Agent ClickUp, artifact.",
  },
];

export const DEMO_DAY_STORY_FLOW = [
  { title: "Situasi", desc: "Pekerjaan apa dan seberapa sering" },
  { title: "Problem", desc: "Masalah dan biayanya, dalam jam atau rupiah" },
  { title: "Solusi", desc: "Tool yang dipakai dan demo berjalan" },
  { title: "Result", desc: "Waktu dan biaya sebelum vs sesudah" },
];

export const DEMO_DAY_RUBRIC = [
  {
    key: "impact",
    weight: 40,
    title: "Dampak",
    desc: "Jam dan biaya yang dihemat, serta logika proyeksinya",
  },
  {
    key: "working_solution",
    weight: 30,
    title: "Solusi berjalan",
    desc: "Demo nyata dan output layak dipakai",
  },
  {
    key: "problem_clarity",
    weight: 15,
    title: "Kejelasan masalah",
    desc: "Situasi dan problem spesifik, disertai angka",
  },
  {
    key: "replicability",
    weight: 15,
    title: "Dapat direplikasi",
    desc: "Bisa dipakai rekan kerja atau divisi lain",
  },
] as const;

export const DEMO_DAY_RATING_MAX = 10;
export const DEMO_DAY_RATING_VALUES = Array.from({ length: DEMO_DAY_RATING_MAX }, (_, index) => index + 1);
export const DEMO_DAY_EVALUATION_NOTE_LIMIT = 2000;

export const DEMO_DAY_RESULT_NOTES = [
  {
    title: "Top 8 ditetapkan",
    desc: "Delapan nilai tertinggi menjadi finalis. Hasil tertutup sampai 11 Desember.",
  },
  {
    title: "Feedback untuk 40 peserta",
    desc: "Dikirim 10 Desember melalui LMS Ailene, tanpa menyebut status finalis.",
  },
  {
    title: "Rubrik yang sama di final",
    desc: `Di final, setiap kriteria diberi skor 1 sampai ${DEMO_DAY_RATING_MAX} dan dihitung sesuai bobotnya.`,
  },
];

export const DEMO_DAY_JURY = [
  { name: "Alfa", role: "VP of Human Capital Hutama Karya", weight: 34 },
  { name: "Raymond", role: "Trainer Sevenpreneur", weight: 33 },
  { name: "Galih", role: "Trainer Sevenpreneur", weight: 33 },
];

export const DEMO_DAY_PRESENTATION_RULES = [
  "Memakai PPT versi submission",
  "Urutan tampil diumumkan di awal acara",
  "Tanda waktu diberikan pada sisa 1 menit",
  "Video submission diputar jika demo terkendala",
];

export const DEMO_DAY_TIMELINE = [
  { date: "27 Nov", title: "Pengumuman dan LMS dibuka" },
  { date: "27 Nov s.d. 8 Des", title: "Pengerjaan dan konsultasi trainer" },
  { date: "8 Des, 23.59 WIB", title: "Submission ditutup" },
  { date: "9 s.d. 10 Des", title: "Kurasi Top 8" },
  { date: "10 Des", title: "Feedback ke 40 peserta" },
  { date: "11 Des", title: "Final dan penetapan juara" },
];

export const DEMO_DAY_RUNDOWN = [
  { time: "00.00–00.10", agenda: "Pembukaan dan rekap perjalanan program", minutes: 10 },
  { time: "00.10–00.20", agenda: "Pengumuman 8 finalis dan urutan tampil", minutes: 10 },
  { time: "00.20–01.20", agenda: "Presentasi finalis 1 sampai 4", minutes: 60 },
  { time: "01.20–01.30", agenda: "Istirahat", minutes: 10 },
  { time: "01.30–02.30", agenda: "Presentasi finalis 5 sampai 8", minutes: 60 },
  {
    time: "02.30–02.45",
    agenda: "Deliberasi juri, peserta menyusun rencana tindak lanjut",
    minutes: 15,
  },
  { time: "02.45–02.55", agenda: "Pengumuman Juara 1, 2, dan 3", minutes: 10 },
  { time: "02.55–03.00", agenda: "Penutupan", minutes: 5 },
];

export const DEMO_DAY_UPLOADS = {
  video: { extensions: ["mp4", "mov", "webm"], maxMb: 200 },
  ppt: { extensions: ["pptx", "ppt", "pdf"], maxMb: 50 },
  outcome: {
    extensions: ["pdf", "docx", "xlsx", "csv", "png", "jpg", "jpeg", "zip"],
    maxMb: 25,
  },
};
