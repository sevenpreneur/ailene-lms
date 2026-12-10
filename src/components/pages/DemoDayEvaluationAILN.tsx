"use client";

import type { DemoDayEvaluation, DemoDayEvaluationInput, DemoDayEvaluationSheet } from "@/apis/demo-day";
import ButtonAILN from "@/components/buttons/ButtonAILN";
import { DEMO_DAY_EVALUATION_NOTE_LIMIT, DEMO_DAY_RATING_MAX, DEMO_DAY_RATING_VALUES, DEMO_DAY_RUBRIC } from "@/lib/demo-day";
import { demoDayFinalists } from "@/lib/demo-day-finalists";
import { Check, ChevronRight, ListChecks, Save } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";

type Draft = Omit<DemoDayEvaluationInput, "finalist_id">;
const emptyDraft: Draft = { impact: 0, working_solution: 0, problem_clarity: 0, replicability: 0, notes: "" };
const numberFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });
const loginUrl = "/auth/login?redirectTo=%2Fdemo-day%2Fpenilaian";

function draftFrom(evaluation?: DemoDayEvaluation): Draft {
  if (!evaluation) return emptyDraft;
  return {
    impact: evaluation.impact,
    working_solution: evaluation.working_solution,
    problem_clarity: evaluation.problem_clarity,
    replicability: evaluation.replicability,
    notes: evaluation.notes,
  };
}

export default function DemoDayEvaluationAILN({ sheet }: { sheet: DemoDayEvaluationSheet }) {
  const [evaluations, setEvaluations] = useState(sheet.evaluations);
  const [activeId, setActiveId] = useState(() =>
    (demoDayFinalists.find(({ id }) => !sheet.evaluations.some((evaluation) => evaluation.finalist_id === id)) ?? demoDayFinalists[0]).id,
  );
  const [drafts, setDrafts] = useState<Partial<Record<number, Draft>>>({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean; expired?: boolean } | null>(null);
  const finalist = demoDayFinalists.find(({ id }) => id === activeId) ?? demoDayFinalists[0];
  const saved = evaluations.find(({ finalist_id }) => finalist_id === activeId);
  const draft = drafts[activeId] ?? draftFrom(saved);
  const complete = DEMO_DAY_RUBRIC.every(({ key }) => draft[key] > 0);
  const testAccount = sheet.judge.weight === 0;
  const hasUnsavedDrafts = Object.values(drafts).some(Boolean);

  useEffect(() => {
    if (!hasUnsavedDrafts) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedDrafts]);

  function selectFinalist(id: number) {
    setActiveId(id);
    setFeedback(null);
  }

  function updateDraft(input: Partial<Draft>) {
    setDrafts((current) => {
      const base = current[activeId] ?? draftFrom(saved);
      return { ...current, [activeId]: { ...base, ...input } };
    });
    setFeedback(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !complete) return;

    setSaving(true);
    setFeedback(null);
    const payload: DemoDayEvaluationInput = {
      finalist_id: activeId,
      impact: draft.impact,
      working_solution: draft.working_solution,
      problem_clarity: draft.problem_clarity,
      replicability: draft.replicability,
      notes: draft.notes,
    };
    try {
      const response = await fetch("/api/demo-day/evaluations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.redirected || response.status === 401) {
        setFeedback({ text: "Sesi Anda sudah berakhir.", error: true, expired: true });
        return;
      }
      if (response.status === 403) {
        setFeedback({ text: "Akun Anda tidak memiliki akses untuk menyimpan penilaian.", error: true });
        return;
      }
      if (!response.ok) throw new Error("Could not save evaluation");

      const updated: DemoDayEvaluation = await response.json();
      setEvaluations((current) => [...current.filter(({ finalist_id }) => finalist_id !== activeId), updated]);
      setDrafts((current) => {
        const next = { ...current };
        delete next[activeId];
        return next;
      });
      setFeedback({ text: `Nilai ${finalist.name} tersimpan.` });
    } catch {
      setFeedback({ text: "Nilai belum tersimpan. Coba simpan kembali.", error: true });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-dvh bg-dashboard-bg px-4 py-7 text-foreground sm:px-6 sm:py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-dashboard-border pb-5">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Demo Day · Final</p>
            <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Borang Penilaian Juri</h1>
          </div>
          <div>
            <p className="font-medium">{sheet.judge.name}</p>
            <p className="text-sm text-muted-foreground">{testAccount ? "Akun uji coba" : `Bobot juri ${sheet.judge.weight}%`}</p>
          </div>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <section aria-labelledby="evaluation-finalists" className="space-y-4 rounded-lg border border-dashboard-border bg-card-1 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 id="evaluation-finalists" className="text-lg font-medium">Finalis</h2>
              <span className="text-sm text-muted-foreground">{evaluations.length}/{demoDayFinalists.length} dinilai</span>
            </div>
            <progress aria-label="Finalis yang sudah dinilai" value={evaluations.length} max={demoDayFinalists.length} className="block h-2 w-full overflow-hidden rounded-full bg-card-2 accent-claude" />
            <select
              aria-labelledby="evaluation-finalists"
              aria-controls="evaluation-form"
              value={activeId}
              disabled={saving}
              onChange={(event) => selectFinalist(Number(event.target.value))}
              className="block w-full rounded-lg border border-dashboard-border bg-card-2 px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-ring lg:hidden"
            >
              {demoDayFinalists.map(({ id, name }) => {
                const isSaved = evaluations.some(({ finalist_id }) => finalist_id === id);
                const isEdited = Boolean(drafts[id]);
                const suffix = isEdited ? " (belum disimpan)" : isSaved ? " (dinilai)" : "";
                return <option key={id} value={id}>{name}{suffix}</option>;
              })}
            </select>
            <ul className="hidden gap-1.5 lg:grid">
              {demoDayFinalists.map(({ id, name, unit }) => {
                const isSaved = evaluations.some(({ finalist_id }) => finalist_id === id);
                const isEdited = Boolean(drafts[id]);
                return (
                  <li key={id}>
                    <ButtonAILN
                      variant={id === activeId ? "outlineActive" : "menu"}
                      size="row"
                      width="full"
                      aria-pressed={id === activeId}
                      aria-controls="evaluation-form"
                      disabled={saving}
                      onClick={() => selectFinalist(id)}
                    >
                      <span className="grid min-w-0 flex-1 gap-0.5 py-0.5">
                        <span className="leading-snug">{name}</span>
                        <span className="text-xs font-normal text-muted-foreground">{unit}</span>
                        {isEdited && <span className="text-xs font-normal text-muted-foreground">Belum disimpan</span>}
                      </span>
                      {isSaved ? <><Check size={16} aria-hidden="true" /><span className="sr-only">Sudah dinilai</span></> : <ChevronRight size={16} aria-hidden="true" />}
                    </ButtonAILN>
                  </li>
                );
              })}
            </ul>
          </section>

          <form id="evaluation-form" aria-labelledby="evaluation-name" onSubmit={submit} className="min-w-0 rounded-lg border border-dashboard-border bg-card-1">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashboard-border p-5 sm:p-6">
              <div>
                <p className="mb-1 text-sm text-muted-foreground">{finalist.unit}</p>
                <h2 id="evaluation-name" className="text-2xl font-medium tracking-tight sm:text-3xl">{finalist.name}</h2>
              </div>
              {saved && (
                <div className="text-sm">
                  <p className="text-muted-foreground">Nilai tersimpan</p>
                  <p className="font-headline text-2xl font-medium tabular-nums">{numberFormat.format(saved.score)}<span className="text-sm text-muted-foreground"> / 100</span></p>
                  {!testAccount && <p className="text-muted-foreground">Kontribusi {numberFormat.format(saved.contribution)} / {sheet.judge.weight}</p>}
                </div>
              )}
            </div>

            <div className="px-5 pt-4 sm:px-6">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <ListChecks size={16} aria-hidden="true" /> Pilih skor 1–{DEMO_DAY_RATING_MAX} untuk setiap kriteria.
              </p>
            </div>
            <div className="divide-y divide-dashboard-border px-5 sm:px-6">
              {DEMO_DAY_RUBRIC.map(({ key, title, weight, desc }) => (
                <fieldset key={key} disabled={saving} aria-describedby={`rubric-${key}`} className="relative min-w-0 pt-4 pb-4">
                  <legend className="sr-only">{title}, bobot {weight}%</legend>
                  <div className="grid items-center gap-3 xl:grid-cols-[minmax(0,1fr)_auto]">
                    <div>
                      <p aria-hidden="true" className="font-medium">{title} <span className="ml-1 text-sm text-muted-foreground">{weight}%</span></p>
                      <p id={`rubric-${key}`} className="text-sm text-muted-foreground">{desc}</p>
                    </div>
                    <div className="grid w-full max-w-[24rem] grid-cols-5 gap-1.5 sm:grid-cols-10 xl:w-96">
                      {DEMO_DAY_RATING_VALUES.map((score) => (
                        <label key={score} className="cursor-pointer">
                          <input type="radio" className="peer sr-only" name={key} value={score} checked={draft[key] === score} onChange={() => updateDraft({ [key]: score })} required />
                          <span className="grid h-10 place-items-center rounded-lg border border-dashboard-border bg-card-2 text-sm font-medium peer-checked:border-claude peer-checked:bg-hijau-t peer-checked:text-claude peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:opacity-60 dark:peer-checked:bg-claude/20 dark:peer-checked:text-lime-bright">{score}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </fieldset>
              ))}
            </div>

            <div className="space-y-2 border-t border-dashboard-border p-5 sm:p-6">
              <label htmlFor="evaluation-notes" className="block font-medium">Catatan juri <span className="ml-1 text-sm font-normal text-muted-foreground">Opsional</span></label>
              <textarea id="evaluation-notes" rows={3} className="block w-full rounded-lg border border-dashboard-border bg-dashboard-bg p-3 text-sm focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60" value={draft.notes} maxLength={DEMO_DAY_EVALUATION_NOTE_LIMIT} disabled={saving} onChange={(event) => updateDraft({ notes: event.target.value })} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashboard-border p-5 sm:px-6">
              <div role={feedback?.error ? "alert" : "status"} className={feedback?.error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
                {feedback?.text}
                {feedback?.expired && <> <Link href={loginUrl} target="_blank" rel="noopener noreferrer" className="underline">Masuk kembali</Link></>}
              </div>
              <ButtonAILN variant="primary" type="submit" disabled={saving || !complete}>
                <Save size={16} aria-hidden="true" /> {saving ? "Menyimpan…" : saved ? "Simpan perubahan" : "Simpan nilai"}
              </ButtonAILN>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
