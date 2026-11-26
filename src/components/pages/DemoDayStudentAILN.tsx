"use client";

import ButtonAILN from "@/components/buttons/ButtonAILN";
import DisabledActionButtonAILN from "@/components/buttons/DisabledActionButtonAILN";
import SectionContainerAILN from "@/components/cards/SectionContainerAILN";
import FieldAILN from "@/components/fields/FieldAILN";
import GuidedFileFieldAILN from "@/components/fields/GuidedFileFieldAILN";
import InputAILN from "@/components/fields/InputAILN";
import PageContainerAILN from "@/components/pages/PageContainerAILN";
import PageHeaderAILN from "@/components/titles/PageHeaderAILN";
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
import { isGuidedProofLink } from "@/lib/guided-use-case";
import dayjs from "dayjs";
import { ArrowRight, CalendarClock, Link2, ShieldCheck } from "lucide-react";
import { useState } from "react";

type SourceMode = "link" | "file";

const FILE_NOTE = "Beri nama file dengan format " + DEMO_DAY_FILE_NAME_FORMAT + ".";

function deadlineLabel(): string {
  const now = dayjs();
  if (now.isAfter(DEMO_DAY_SUBMISSION_DEADLINE)) return "Submission ditutup";
  const days = DEMO_DAY_SUBMISSION_DEADLINE.diff(now, "day");
  if (days >= 1) return `Ditutup ${days} hari lagi`;
  const hours = Math.max(DEMO_DAY_SUBMISSION_DEADLINE.diff(now, "hour"), 1);
  return `Ditutup ${hours} jam lagi`;
}

function linkError(value: string): string | undefined {
  if (!value.trim() || isGuidedProofLink(value.trim())) return undefined;
  return "Masukkan link lengkap yang diawali https://";
}

function SourceToggle({
  value,
  onChange,
  label,
}: {
  value: SourceMode;
  onChange: (mode: SourceMode) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-2">
      {(
        [
          ["link", "Kirim link"],
          ["file", "Upload file"],
        ] as const
      ).map(([mode, text]) => (
        <ButtonAILN
          key={mode}
          type="button"
          variant={value === mode ? "chipActive" : "chip"}
          size="chip"
          aria-pressed={value === mode}
          onClick={() => onChange(mode)}
        >
          {text}
        </ButtonAILN>
      ))}
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-medium uppercase tracking-wide text-claude dark:text-lime-bright">
      {children}
    </p>
  );
}

function SubmissionForm() {
  const [videoMode, setVideoMode] = useState<SourceMode>("link");
  const [videoLink, setVideoLink] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [pptFile, setPptFile] = useState<File | null>(null);
  const [outcomeLink, setOutcomeLink] = useState("");
  const [outcomeFile, setOutcomeFile] = useState<File | null>(null);
  const [greenDataOnly, setGreenDataOnly] = useState(false);

  return (
    <SectionContainerAILN
      title="Pengumpulan Capstone"
      desc={`Batas akhir ${DEMO_DAY_SUBMISSION_DEADLINE.format("D MMM YYYY, HH.mm")} WIB. Tidak ada revisi setelah batas akhir.`}
    >
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="flex flex-col gap-3">
          <FieldAILN
            id={`demo-day-video-${videoMode}`}
            label="1. Video demo"
            required
            hint="Rekaman layar 3–5 menit disertai narasi. Pastikan akses link terbuka untuk penilai."
          >
            <SourceToggle
              value={videoMode}
              onChange={setVideoMode}
              label="Cara mengirim video"
            />
          </FieldAILN>
          {videoMode === "link" ? (
            <InputAILN
              inputId="demo-day-video-link"
              inputType="url"
              inputIcon={<Link2 className="size-4" />}
              inputPlaceholder="https://drive.google.com/..."
              value={videoLink}
              onInputChange={setVideoLink}
              errorMessage={linkError(videoLink)}
            />
          ) : (
            <GuidedFileFieldAILN
              id="demo-day-video-file"
              file={videoFile}
              onChange={setVideoFile}
              extensions={DEMO_DAY_UPLOADS.video.extensions}
              maxMb={DEMO_DAY_UPLOADS.video.maxMb}
              note={FILE_NOTE}
            />
          )}
        </div>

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
          />
        </FieldAILN>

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
            />
          </FieldAILN>
        </div>

        <label className="flex items-start gap-3 rounded-lg border border-dashboard-border bg-card-2/50 p-3 text-sm">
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

        <DisabledActionButtonAILN
          type="submit"
          variant="primary"
          size="medium"
          reason="Pengumpulan capstone belum tersedia di LMS. Isian ini belum dapat disimpan."
        >
          Kirim capstone
        </DisabledActionButtonAILN>
      </form>
    </SectionContainerAILN>
  );
}

function Guidelines() {
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <SectionContainerAILN
        title="Capstone berjalan dalam dua tahap"
        desc="Dikerjakan individu supaya progres terpantau, keterlibatan di kelas terlihat, dan tanpa free rider."
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {DEMO_DAY_STAGES.map((stage) => (
            <div
              key={stage.title}
              className="flex flex-col gap-2 rounded-lg border border-dashboard-border bg-card-2/50 p-4"
            >
              <Eyebrow>{stage.tag}</Eyebrow>
              <div>
                <h3 className="text-lg font-medium">{stage.title}</h3>
                <p className="text-sm text-muted-foreground">{stage.desc}</p>
              </div>
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                {stage.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </SectionContainerAILN>

      <SectionContainerAILN
        title="Yang dikumpulkan"
        desc="Tahap 1 · Penyisihan"
      >
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {DEMO_DAY_DELIVERABLES.map((item) => (
              <div
                key={item.title}
                className="flex flex-col gap-1 rounded-lg border border-dashboard-border p-4"
              >
                <h3 className="text-sm font-medium">{item.title}</h3>
                <Eyebrow>{item.tag}</Eyebrow>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Alur isi video dan PPT</p>
            <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {DEMO_DAY_STORY_FLOW.map((step, index) => (
                <li
                  key={step.title}
                  className="flex items-start gap-2 rounded-lg bg-card-2 p-3"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sevenpreneur-coal text-xs text-white dark:bg-white dark:text-sevenpreneur-coal">
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">
                      {step.title}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {step.desc}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <p className="flex items-start gap-2 rounded-lg border border-dashboard-border p-3 text-sm">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-claude dark:text-lime-bright" />
            <span>
              Format nama file{" "}
              <span className="font-medium">{DEMO_DAY_FILE_NAME_FORMAT}</span>.
              Hanya data contoh atau kategori hijau Traffic Light.
            </span>
          </p>
        </div>
      </SectionContainerAILN>

      <SectionContainerAILN
        title="Penilaian"
        desc="Dinilai tim Sevenpreneur. Skor 1 sampai 5 per kriteria, dikalikan bobotnya."
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[3fr_2fr]">
          <ul className="flex flex-col divide-y divide-dashboard-border">
            {DEMO_DAY_RUBRIC.map((item) => (
              <li key={item.title} className="flex gap-4 py-3 first:pt-0">
                <span className="w-14 shrink-0 font-headline text-2xl font-medium">
                  {item.weight}%
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">
                    {item.title}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {item.desc}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <ul className="flex flex-col gap-3 rounded-lg bg-card-2 p-4">
            {DEMO_DAY_RESULT_NOTES.map((note) => (
              <li key={note.title}>
                <p className="text-sm font-medium">{note.title}</p>
                <p className="text-sm text-muted-foreground">{note.desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </SectionContainerAILN>

      <SectionContainerAILN title="Timeline" desc="27 November s.d. 11 Desember 2026">
        <ol className="flex flex-col">
          {DEMO_DAY_TIMELINE.map((item, index) => (
            <li key={item.title} className="flex gap-3">
              <span className="flex flex-col items-center">
                <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-claude dark:bg-lime-bright" />
                {index < DEMO_DAY_TIMELINE.length - 1 && (
                  <span className="w-px flex-1 bg-dashboard-border" />
                )}
              </span>
              <span className="pb-4">
                <span className="block text-sm font-medium">{item.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {item.date}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </SectionContainerAILN>

      <SectionContainerAILN
        title="Babak final, 11 Desember"
        desc="Tahap 2 · Rubrik sama dengan penyisihan. Tiga nilai tertinggi menjadi Juara 1, 2, dan 3."
      >
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">Skema penjurian</p>
              <ul className="flex flex-col divide-y divide-dashboard-border">
                {DEMO_DAY_JURY.map((juror) => (
                  <li
                    key={juror.name}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <span>
                      <span className="block text-sm font-medium">
                        {juror.name}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {juror.role}
                      </span>
                    </span>
                    <span className="font-headline text-xl font-medium">
                      {juror.weight}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">Aturan presentasi</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-card-2 p-3">
                  <p className="font-headline text-2xl font-medium">5</p>
                  <p className="text-xs text-muted-foreground">
                    menit presentasi per finalis
                  </p>
                </div>
                <div className="rounded-lg bg-card-2 p-3">
                  <p className="font-headline text-2xl font-medium">10</p>
                  <p className="text-xs text-muted-foreground">
                    menit tanya jawab dengan juri
                  </p>
                </div>
              </div>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {DEMO_DAY_PRESENTATION_RULES.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Rundown hari H</p>
            <div className="overflow-x-auto rounded-lg border border-dashboard-border">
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
                      <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                        {row.time}
                      </td>
                      <td className="px-3 py-2">{row.agenda}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {row.minutes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground">
              Slot 15 menit per finalis. Timekeeper memberi tanda pada sisa 1
              menit presentasi. Video submission diputar jika demo langsung
              terkendala.
            </p>
          </div>
        </div>
      </SectionContainerAILN>
    </div>
  );
}

export default function DemoDayStudentAILN() {
  return (
    <PageContainerAILN>
      <div className="flex w-full flex-col gap-6">
        <PageHeaderAILN
          title="Demo Day"
          desc="Capstone Project AI Fundamentals: juknis dan pengumpulan karya."
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-dashboard-border bg-card-1 px-3 py-1 text-xs font-medium">
            <CalendarClock className="size-3.5" />
            {deadlineLabel()}
          </span>
        </PageHeaderAILN>

        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {DEMO_DAY_FACTS.map((fact) => (
            <div
              key={fact.label}
              className="rounded-lg border border-dashboard-border bg-card-1 p-4"
            >
              <dt className="text-xs text-muted-foreground">{fact.label}</dt>
              <dd className="font-headline text-lg font-medium">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>

        <a
          href="#pengumpulan"
          className="inline-flex items-center gap-1 self-start text-sm font-medium text-claude underline-offset-4 hover:underline lg:hidden dark:text-lime-bright"
        >
          Langsung ke pengumpulan
          <ArrowRight className="size-4" />
        </a>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
          <Guidelines />
          <div id="pengumpulan" className="scroll-mt-20">
            <SubmissionForm />
          </div>
        </div>
      </div>
    </PageContainerAILN>
  );
}
