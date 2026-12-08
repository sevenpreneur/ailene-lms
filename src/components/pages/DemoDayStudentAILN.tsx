"use client";

import type { DemoDayState, DemoDaySubmission } from "@/apis/demo-day";
import ButtonAILN from "@/components/buttons/ButtonAILN";
import DisabledActionButtonAILN from "@/components/buttons/DisabledActionButtonAILN";
import styles from "@/components/css/DemoDayStudentAILN.module.css";
import FieldAILN from "@/components/fields/FieldAILN";
import GuidedFileFieldAILN from "@/components/fields/GuidedFileFieldAILN";
import InputAILN from "@/components/fields/InputAILN";
import PageContainerAILN from "@/components/pages/PageContainerAILN";
import {
  DEMO_DAY_DELIVERABLES,
  DEMO_DAY_FACTS,
  DEMO_DAY_FILE_NAME_FORMAT,
  DEMO_DAY_JURY,
  DEMO_DAY_PRESENTATION_RULES,
  DEMO_DAY_RESULT_NOTES,
  DEMO_DAY_RUBRIC,
  DEMO_DAY_RUNDOWN,
  DEMO_DAY_STAGES,
  DEMO_DAY_STORY_FLOW,
  DEMO_DAY_SUBMISSION_DEADLINE,
  DEMO_DAY_TIMELINE,
  DEMO_DAY_UPLOADS,
} from "@/lib/demo-day";
import { uploadPublicFile } from "@/lib/storage-upload";
import dayjs from "dayjs";
import {
  ArrowDownRight,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Link2,
  LockKeyhole,
  Play,
  Presentation,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

const FILE_NOTE = "Beri nama file dengan format " + DEMO_DAY_FILE_NAME_FORMAT + ".";

function deadlineLabel(deadlineAt: string): string {
  const deadline = dayjs(deadlineAt);
  const now = dayjs();
  if (!now.isBefore(deadline)) return "Submission ditutup";
  const days = deadline.diff(now, "day");
  if (days >= 1) return `Ditutup ${days} hari lagi`;
  const hours = Math.max(deadline.diff(now, "hour"), 1);
  return `Ditutup ${hours} jam lagi`;
}

function linkError(value: string): string | undefined {
  if (!value.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    if (url.protocol === "https:" && url.hostname && !url.username && !url.password) {
      return undefined;
    }
  } catch {
    // Show the same field error for malformed URLs.
  }
  return "Masukkan link lengkap yang diawali https://";
}

function googleDriveLinkError(value: string): string | undefined {
  if (!value.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    if (
      url.protocol === "https:" &&
      url.hostname === "drive.google.com" &&
      !url.username &&
      !url.password
    ) {
      return undefined;
    }
  } catch {
    // Show the same field error for malformed URLs.
  }
  return "Masukkan link Google Drive yang diawali https://drive.google.com/...";
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-medium uppercase tracking-[0.14em] text-claude dark:text-lime-bright">
      {children}
    </p>
  );
}

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-5 flex items-start gap-4 border-b border-dashboard-border pb-4">
      <span className="font-headline text-lg font-medium text-claude dark:text-lime-bright">
        {number}
      </span>
      <div className="min-w-0">
        <h2 className="font-headline text-xl font-medium leading-tight sm:text-2xl">
          {title}
        </h2>
        {description && (
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

function SubmissionForm({
  projectId,
  initialState,
}: {
  projectId: string;
  initialState: DemoDayState | null;
}) {
  const backendReady = initialState !== null;
  const deadline = dayjs(initialState?.deadline_at ?? DEMO_DAY_SUBMISSION_DEADLINE);
  const closed = !dayjs().isBefore(deadline);
  const [saved, setSaved] = useState<DemoDaySubmission | null>(
    initialState?.submission ?? null,
  );
  const [videoLink, setVideoLink] = useState(saved?.video_url ?? "");
  const [pptFile, setPptFile] = useState<File | null>(null);
  const [outcomeLink, setOutcomeLink] = useState(saved?.outcome_url ?? "");
  const [outcomeFile, setOutcomeFile] = useState<File | null>(null);
  const [greenDataOnly, setGreenDataOnly] = useState(Boolean(saved));
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!backendReady || closed || pending) return;
    if (
      !videoLink.trim() ||
      googleDriveLinkError(videoLink) ||
      (!pptFile && !saved?.ppt_url) ||
      !outcomeLink.trim() ||
      linkError(outcomeLink) ||
      !greenDataOnly
    ) {
      toast.error("Lengkapi link Google Drive video, PPT, link outcome, dan konfirmasi data.");
      return;
    }

    setPending(true);
    try {
      const videoURL = videoLink.trim();
      const pptURL = pptFile
        ? await uploadPublicFile(pptFile, "demo-day/presentations")
        : saved?.ppt_url ?? "";
      const outcomeFileURL = outcomeFile
        ? await uploadPublicFile(outcomeFile, "demo-day/outcomes")
        : saved?.outcome_file_url ?? null;
      const response = await fetch("/api/demo-day/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          video_url: videoURL,
          ppt_url: pptURL,
          outcome_url: outcomeLink.trim(),
          outcome_file_url: outcomeFileURL,
          green_data_only: greenDataOnly,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          response.status === 409
            ? "Batas pengumpulan sudah lewat. Submission tidak diubah."
            : payload?.message ?? "Capstone belum dapat dikirim. Coba lagi.",
        );
        return;
      }
      setSaved(payload as DemoDaySubmission);
      setVideoLink(videoURL);
      setPptFile(null);
      setOutcomeFile(null);
      toast.success("Capstone berhasil disimpan.");
    } catch {
      toast.error("File atau submission belum berhasil dikirim. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-labelledby="submission-title"
      className="overflow-hidden rounded-lg border border-dashboard-border bg-card-1 shadow-sm"
    >
      <div className={`${styles.softGlowPanel} border-b border-dashboard-border px-5 py-5`}>
        <div className="mb-3 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-claude dark:text-lime-bright">
          {saved ? (
            <Check className="size-4" aria-hidden="true" />
          ) : backendReady && !closed ? (
            <Clock3 className="size-4" aria-hidden="true" />
          ) : (
            <LockKeyhole className="size-4" aria-hidden="true" />
          )}
          {saved
            ? "Sudah dikirim"
            : backendReady && !closed
              ? "Siap untuk dikirim"
              : closed
                ? "Pengumpulan ditutup"
                : "Belum tersedia"}
        </div>
        <h2 id="submission-title" className="font-headline text-2xl font-medium">
          Pengumpulan capstone
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Siapkan video, presentasi, dan outcome sebelum{" "}
          {DEMO_DAY_SUBMISSION_DEADLINE.format("D MMM YYYY, HH.mm")} WIB.
        </p>
        {!backendReady && (
          <p className="mt-3 border-l-2 border-claude pl-3 text-xs leading-5 text-foreground dark:border-lime-bright">
            Endpoint atau tabel Demo Day belum tersedia. Isian belum dapat disimpan.
          </p>
        )}
        {saved && (
          <p className="mt-3 text-xs text-muted-foreground">
            Terakhir dikirim {dayjs(saved.submitted_at).tz("Asia/Jakarta").format("D MMM YYYY, HH.mm")} WIB.
            {closed ? " Submission tidak dapat diubah lagi." : " Bisa diperbarui sebelum batas akhir."}
          </p>
        )}
      </div>
      <form className="flex flex-col gap-6 p-5" onSubmit={handleSubmit}>
        <InputAILN
          inputId="demo-day-video-link"
          inputName="1. Video demo (Google Drive)"
          required
          inputType="url"
          inputIcon={<Link2 className="size-4" />}
          inputPlaceholder="https://drive.google.com/file/d/..."
          value={videoLink}
          onInputChange={setVideoLink}
          errorMessage={googleDriveLinkError(videoLink)}
          hint="Rekaman layar 3–5 menit disertai narasi. Pastikan akses Google Drive terbuka untuk penilai."
        />

        <FieldAILN
          id="demo-day-ppt"
          label="2. PPT presentasi"
          required
          hint="Dipaparkan dalam 5 menit saat final. Versi ini yang dipakai di hari H."
        >
          <GuidedFileFieldAILN
            id="demo-day-ppt"
            file={pptFile}
            onChange={setPptFile}
            extensions={DEMO_DAY_UPLOADS.ppt.extensions}
            maxMb={DEMO_DAY_UPLOADS.ppt.maxMb}
            note={FILE_NOTE}
            selectionLabel="Pilih file dari perangkat"
          />
        </FieldAILN>
        {saved?.ppt_url && !pptFile && (
          <a
            href={saved.ppt_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-claude underline-offset-4 hover:underline dark:text-lime-bright"
          >
            Lihat PPT yang tersimpan
          </a>
        )}

        <div className="flex flex-col gap-3">
          <InputAILN
            inputId="demo-day-outcome-link"
            inputName="3. Link workflow / outcome"
            required
            inputType="url"
            inputIcon={<Link2 className="size-4" />}
            inputPlaceholder="https://..."
            value={outcomeLink}
            onInputChange={setOutcomeLink}
            errorMessage={linkError(outcomeLink)}
            hint="Agen Copilot, Skill atau Super Agent ClickUp, artifact. Harus dapat dibuka penilai."
          />
          <FieldAILN
            id="demo-day-outcome-file"
            label="File outcome pendukung (opsional)"
            hint="Contoh output, hitungan sebelum vs sesudah, atau dokumen hasil."
          >
            <GuidedFileFieldAILN
              id="demo-day-outcome-file"
              file={outcomeFile}
              onChange={setOutcomeFile}
              extensions={DEMO_DAY_UPLOADS.outcome.extensions}
              maxMb={DEMO_DAY_UPLOADS.outcome.maxMb}
              note={FILE_NOTE}
              selectionLabel="Pilih file dari perangkat"
            />
          </FieldAILN>
          {saved?.outcome_file_url && !outcomeFile && (
            <a
              href={saved.outcome_file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-claude underline-offset-4 hover:underline dark:text-lime-bright"
            >
              Lihat file outcome yang tersimpan
            </a>
          )}
        </div>

        <label className="flex items-start gap-3 rounded-lg border border-dashboard-border bg-card-2 p-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-[var(--claude)]"
            checked={greenDataOnly}
            onChange={(event) => setGreenDataOnly(event.target.checked)}
          />
          <span>
            Saya hanya memakai data contoh atau data kategori hijau Traffic
            Light di video, PPT, dan outcome.
          </span>
        </label>

        {backendReady && !closed ? (
          <ButtonAILN
            type="submit"
            variant="primary"
            size="medium"
            disabled={pending}
          >
            {pending ? "Mengirim capstone..." : saved ? "Perbarui capstone" : "Kirim capstone"}
          </ButtonAILN>
        ) : (
          <DisabledActionButtonAILN
            type="submit"
            variant="primary"
            size="medium"
            reason={
              closed
                ? "Batas pengumpulan sudah lewat."
                : "Backend Demo Day belum tersedia untuk menyimpan isian."
            }
          >
            Kirim capstone
          </DisabledActionButtonAILN>
        )}
      </form>
    </section>
  );
}

function Guidelines() {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <section className="rounded-lg border border-dashboard-border bg-card-1 p-5 sm:p-6">
        <SectionHeading
          number="01"
          title="Dari penyisihan ke panggung final"
          description="Capstone dikerjakan individu. Setiap peserta menunjukkan solusi yang benar-benar berjalan."
        />
        <div className="grid gap-3 md:grid-cols-2">
          {DEMO_DAY_STAGES.map((stage, index) => {
            const isFinal = index === 1;
            return (
              <article
                key={stage.title}
                className={
                  "rounded-lg border p-5 text-foreground " +
                  (isFinal
                    ? `${styles.stageSpotlight} border-claude/25 dark:border-claude/35`
                    : `${styles.softGlowPanel} border-dashboard-border`)
                }
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <Eyebrow>{stage.tag}</Eyebrow>
                    <h3 className="mt-2 font-headline text-2xl font-medium">
                      {stage.title}
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {stage.desc}
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="font-headline text-4xl leading-none text-claude/25 dark:text-lime-bright/25"
                  >
                    0{index + 1}
                  </span>
                </div>
                <ol className="space-y-3">
                  {stage.steps.map((step, stepIndex) => (
                    <li key={step} className="flex gap-3 text-sm leading-5">
                      <span className="font-medium tabular-nums text-claude dark:text-lime-bright">
                        {String(stepIndex + 1).padStart(2, "0")}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </article>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-dashboard-border bg-linear-to-b from-card-1 to-card-2 p-5 sm:p-6 dark:from-card-1 dark:to-card-1">
        <SectionHeading
          number="02"
          title="Tiga hal yang perlu disiapkan"
          description="Susun materi dengan alur yang ringkas dan pastikan penilai dapat membuka setiap tautan."
        />
        <div className="divide-y divide-dashboard-border border-y border-dashboard-border">
          {DEMO_DAY_DELIVERABLES.map((item, index) => {
            const Icon = [Play, Presentation, Link2][index];
            return (
              <div
                key={item.title}
                className="grid gap-3 py-4 sm:grid-cols-[40px_minmax(0,1fr)_auto] sm:items-center sm:gap-4"
              >
                <span className="flex size-10 items-center justify-center rounded-lg bg-hijau-t/80 text-claude dark:bg-claude/20 dark:text-lime-bright">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-headline text-lg font-medium">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-5 text-muted-foreground">
                    {item.desc}
                  </p>
                </div>
                <span className="w-fit rounded-full border border-dashboard-border bg-card-1 px-3 py-1 text-xs font-medium text-foreground dark:bg-card-2">
                  {item.tag}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-6">
          <h3 className="font-headline text-lg font-medium">
            Cerita yang perlu terlihat di video dan PPT
          </h3>
          <ol className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {DEMO_DAY_STORY_FLOW.map((step, index) => (
              <li
                key={step.title}
                className="rounded-lg border border-dashboard-border bg-card-1 p-3 dark:bg-card-2"
              >
                <span className="text-xs font-medium text-claude dark:text-lime-bright">
                  0{index + 1} / 04
                </span>
                <p className="mt-2 font-medium">{step.title}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {step.desc}
                </p>
              </li>
            ))}
          </ol>
        </div>
        <div
          className={`${styles.calloutGradient} mt-5 flex items-start gap-3 rounded-lg border border-claude/20 border-l-2 border-l-claude p-4 text-sm leading-6 dark:border-claude/30 dark:border-l-lime-bright`}
        >
          <ShieldCheck
            className="mt-0.5 size-5 shrink-0 text-claude dark:text-lime-bright"
            aria-hidden="true"
          />
          <p>
            Gunakan nama file <strong className="font-medium">{DEMO_DAY_FILE_NAME_FORMAT}</strong>.
            Video, PPT, dan outcome hanya boleh memakai data contoh atau kategori
            hijau Traffic Light.
          </p>
        </div>
      </section>

      <section id="penilaian" className="scroll-mt-6 rounded-lg border border-dashboard-border bg-card-1 p-5 sm:p-6">
        <SectionHeading
          number="03"
          title="Apa yang paling menentukan nilai?"
          description="Tim Sevenpreneur memberi skor 1–5 per kriteria. Dampak dan solusi yang berjalan mendapat bobot terbesar."
        />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_220px]">
          <ul className="space-y-5">
            {DEMO_DAY_RUBRIC.map((item) => (
              <li key={item.title}>
                <div className="mb-2 flex items-baseline justify-between gap-4">
                  <div>
                    <h3 className="font-medium">{item.title}</h3>
                    <p className="text-xs leading-5 text-muted-foreground">
                      {item.desc}
                    </p>
                  </div>
                  <span className="shrink-0 font-headline text-2xl font-medium tabular-nums text-claude dark:text-lime-bright">
                    {item.weight}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-card-2">
                  <div
                    className={`${styles.rubricBar} h-full rounded-full`}
                    style={{ width: item.weight + "%" }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className={`${styles.stageMesh} rounded-lg border border-dashboard-border p-4`}>
            <div className="flex items-center gap-2 text-claude dark:text-lime-bright">
              <Trophy className="size-5" aria-hidden="true" />
              <h3 className="font-headline text-lg font-medium text-foreground">
                Setelah dinilai
              </h3>
            </div>
            <ul className="mt-4 space-y-4">
              {DEMO_DAY_RESULT_NOTES.map((note) => (
                <li key={note.title} className="border-l-2 border-claude/30 pl-3 dark:border-lime-bright/35">
                  <p className="text-sm font-medium">{note.title}</p>
                  <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                    {note.desc}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section
        id="timeline"
        className={`${styles.softGlowPanel} scroll-mt-6 rounded-lg border border-dashboard-border p-5 sm:p-6`}
      >
        <SectionHeading
          number="04"
          title="Tanggal yang perlu diingat"
          description="Pengerjaan dimulai 27 November. Batas pengumpulan 8 Desember pukul 23.59 WIB."
        />
        <ol className="relative ml-2 border-l border-dashboard-border">
          {DEMO_DAY_TIMELINE.map((item, index) => {
            const isDeadline = item.date.startsWith("8 Des");
            return (
              <li key={item.title} className="relative pb-5 pl-6 last:pb-0">
                <span
                  aria-hidden="true"
                  className={
                    "absolute -left-[5px] top-1.5 size-2.5 rounded-full " +
                    (isDeadline
                      ? "bg-claude ring-4 ring-hijau-t dark:bg-lime-bright dark:ring-claude/25"
                      : "bg-dashboard-border")
                  }
                />
                <div
                  className={
                    "flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4 " +
                    (isDeadline ? "font-medium text-claude dark:text-lime-bright" : "")
                  }
                >
                  <span className="w-28 shrink-0 text-xs font-medium uppercase tracking-wide">
                    {item.date}
                  </span>
                  <span className="text-sm">{item.title}</span>
                </div>
                {index === 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Setiap peserta mengerjakan capstone secara individu.
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section id="final" className="scroll-mt-6 rounded-lg border border-dashboard-border bg-card-1 p-5 sm:p-6">
        <SectionHeading
          number="05"
          title="Final, 11 Desember"
          description="Delapan finalis tampil. Rubrik penilaian tetap sama dengan babak penyisihan."
        />
        <div className="grid gap-5 md:grid-cols-2">
          <div className={`${styles.stageSpotlight} flex flex-col gap-3 rounded-lg border border-claude/25 p-5 text-forest-deep dark:border-claude/35 dark:text-white`}>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-claude dark:text-lime-bright">
              Di atas panggung
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="font-headline text-4xl font-medium">05</p>
                <p className="mt-1 text-sm text-forest-deep/75 dark:text-white/75">menit presentasi</p>
              </div>
              <div>
                <p className="font-headline text-4xl font-medium">10</p>
                <p className="mt-1 text-sm text-forest-deep/75 dark:text-white/75">menit tanya jawab</p>
              </div>
            </div>
            <ul className="space-y-2 border-t border-claude/15 pt-4 dark:border-white/15">
              {DEMO_DAY_PRESENTATION_RULES.map((rule) => (
                <li key={rule} className="flex gap-2 text-xs leading-5 text-forest-deep/85 dark:text-white/85">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-claude dark:text-lime-bright" aria-hidden="true" />
                  {rule}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-dashboard-border p-5">
            <h3 className="font-headline text-lg font-medium">Dewan juri</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Tiga nilai tertinggi menjadi Juara 1, 2, dan 3.
            </p>
            <ul className="mt-4 divide-y divide-dashboard-border">
              {DEMO_DAY_JURY.map((juror) => (
                <li key={juror.name} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    <span className="block text-sm font-medium">{juror.name}</span>
                    <span className="block text-xs text-muted-foreground">{juror.role}</span>
                  </span>
                  <span className="font-headline text-lg font-medium tabular-nums">
                    {juror.weight}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-6">
          <h3 className="font-headline text-lg font-medium">Rundown tiga jam</h3>
          <div className="mt-3 overflow-x-auto rounded-lg border border-dashboard-border">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="bg-card-2 text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Waktu</th>
                  <th className="px-3 py-2 font-medium">Agenda</th>
                  <th className="px-3 py-2 text-right font-medium">Menit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashboard-border">
                {DEMO_DAY_RUNDOWN.map((row) => (
                  <tr key={row.time}>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">{row.time}</td>
                    <td className="px-3 py-2">{row.agenda}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.minutes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            Slot 15 menit per finalis. Video submission diputar jika demo langsung terkendala.
          </p>
        </div>
      </section>
    </div>
  );
}

export default function DemoDayStudentAILN({
  projectId,
  initialState,
}: {
  projectId: string;
  initialState: DemoDayState | null;
}) {
  const deadlineAt =
    initialState?.deadline_at ??
    DEMO_DAY_SUBMISSION_DEADLINE.add(1, "minute").toISOString();
  return (
    <PageContainerAILN className="bg-card-2 dark:bg-background">
      <main className="flex w-full min-w-0 flex-col gap-5">
        <header
          className={`${styles.heroSurface} relative isolate overflow-hidden rounded-lg border border-dashboard-border text-forest-deep dark:text-white`}
        >
          <div
            aria-hidden="true"
            className={`${styles.liquid} -top-28 -right-24 -z-10 aspect-square w-[420px] sm:-top-32 sm:-right-16 sm:w-[540px] lg:-top-36 lg:-right-12 lg:w-[620px]`}
          >
            <i className={styles.blobForest} />
            <i className={styles.blobLeaf} />
            <i className={styles.blobLime} />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-24 bg-linear-to-t from-card-1/80 to-transparent dark:from-card-1/75"
          />

          <div className="relative grid gap-8 px-5 py-7 sm:px-8 sm:py-9 lg:grid-cols-[minmax(0,1fr)_224px] lg:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-claude dark:text-lime-bright">
                <span className="size-2 rounded-full bg-claude dark:bg-lime-bright" aria-hidden="true" />
                AI Fundamentals / Capstone Project
              </p>
              <h1 className="mt-5 font-headline text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
                Demo Day
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-forest-deep/75 sm:text-base dark:text-white/75">
                Tunjukkan solusi AI yang bekerja dalam proses nyata. Siapkan
                video, presentasi, dan hasilnya untuk babak penyisihan.
              </p>
              <a
                href="#panduan"
                className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-claude underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-claude dark:text-lime-bright"
              >
                Lihat panduan
                <ArrowDownRight className="size-4" aria-hidden="true" />
              </a>
            </div>
            <div className={`${styles.heroGlass} rounded-lg p-5 text-forest-deep dark:text-white`}>
              <div className="flex items-end gap-3 lg:block">
                <span className="font-headline text-7xl font-medium leading-none tracking-tight">
                  11
                </span>
                <span className="pb-1 text-sm font-medium uppercase tracking-[0.14em] text-forest-deep/80 lg:mt-1.5 lg:block dark:text-white/80">
                  Desember 2026
                </span>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-lime-bright px-2.5 py-1 text-xs font-medium text-forest-deep">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                Hari final
              </span>
            </div>
          </div>
          <div className="relative grid grid-cols-2 gap-px border-t border-dashboard-border bg-dashboard-border sm:grid-cols-4">
            {DEMO_DAY_FACTS.slice(1).map((fact) => (
              <div key={fact.label} className="bg-card-1 px-5 py-4 text-foreground sm:px-6">
                <p className="text-xs text-muted-foreground">{fact.label}</p>
                <p className="mt-1 font-headline text-lg font-medium leading-tight">
                  {fact.value}
                </p>
              </div>
            ))}
            <div className={`${styles.deadlineCell} px-5 py-4 text-forest-deep sm:px-6 dark:text-white`}>
              <p className="flex items-center gap-1.5 text-xs font-medium text-claude dark:text-lime-bright">
                <Clock3 className="size-3.5" aria-hidden="true" />
                Batas pengumpulan
              </p>
              <p className="mt-1 font-headline text-lg font-medium leading-tight">
                8 Des, 23.59 WIB
              </p>
            </div>
          </div>
        </header>

        <nav
          aria-label="Bagian halaman Demo Day"
          className="flex gap-1 overflow-x-auto rounded-lg border border-dashboard-border bg-card-1 p-1.5"
        >
          {[
            ["Panduan", "#panduan"],
            ["Penilaian", "#penilaian"],
            ["Timeline", "#timeline"],
            ["Final", "#final"],
            ["Pengumpulan", "#pengumpulan"],
          ].map(([label, href]) => (
            <a
              key={href}
              href={href}
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-card-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-claude dark:focus-visible:outline-lime-bright"
            >
              {label}
              <ChevronRight className="size-3.5 opacity-50" aria-hidden="true" />
            </a>
          ))}
        </nav>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_350px] 2xl:grid-cols-[minmax(0,1fr)_410px]">
          <div id="panduan" className="min-w-0 scroll-mt-6">
            <Guidelines />
          </div>
          <aside id="pengumpulan" className="min-w-0 scroll-mt-6">
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <span className="flex items-center gap-2 text-sm font-medium">
                <Clock3 className="size-4 text-claude dark:text-lime-bright" aria-hidden="true" />
                {deadlineLabel(deadlineAt)}
              </span>
              <a
                href="#timeline"
                className="inline-flex items-center gap-1 text-xs text-claude underline-offset-4 hover:underline dark:text-lime-bright"
              >
                Lihat jadwal
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </a>
            </div>
            <SubmissionForm projectId={projectId} initialState={initialState} />
          </aside>
        </div>
      </main>
    </PageContainerAILN>
  );
}
