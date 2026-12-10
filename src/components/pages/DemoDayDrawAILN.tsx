"use client";

import ButtonAILN from "@/components/buttons/ButtonAILN";
import stageStyles from "@/components/css/DemoDayAILN.module.css";
import styles from "@/components/css/DemoDayDrawAILN.module.css";
import AlertConfirmDialogAILN from "@/components/modals/AlertConfirmDialogAILN";
import type { DemoDayFinalist } from "@/lib/demo-day-finalists";
import { ArrowLeft, Check, RotateCcw, Ticket } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useEffect, useState, useSyncExternalStore } from "react";

const STORAGE_KEY = "demo-day:draw:v1";
const SPIN_DURATION = 2150;
const SPARKS = Array.from({ length: 12 }, (_, index) => ({
  "--spark-angle": `${index * 30}deg`,
  "--spark-distance": index % 2 === 0 ? 0.63 : 0.53,
}) as CSSProperties);
const subscribe = () => () => {};

function readSavedDraw() {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function parseSavedDraw(saved: string | null, total: number) {
  if (!saved) return [];

  const numbers = saved.split(",").map(Number);
  const isValid = numbers.every((number) => Number.isInteger(number) && number >= 1 && number <= total);
  return isValid && new Set(numbers).size === numbers.length ? numbers : [];
}

function drawNumber(available: number[]) {
  const sample = new Uint32Array(1);
  const range = 2 ** 32;
  const limit = range - (range % available.length);

  do {
    window.crypto.getRandomValues(sample);
  } while (sample[0] >= limit);

  return available[sample[0] % available.length];
}

export default function DemoDayDrawAILN({ finalists }: { finalists: readonly DemoDayFinalist[] }) {
  const savedDraw = useSyncExternalStore(subscribe, readSavedDraw, () => null);
  const [localDraw, setLocalDraw] = useState<number[] | null>(null);
  const [reel, setReel] = useState<(number | "?")[] | null>(null);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetFailed, setResetFailed] = useState(false);
  const slots = finalists.map((_, index) => index + 1);
  const numbers = localDraw ?? parseSavedDraw(savedDraw, finalists.length);
  const rolling = reel !== null;
  const revealed = rolling ? numbers.slice(0, -1) : numbers;
  const finalist = finalists[Math.max(0, numbers.length - 1)];
  const upcoming = finalists[numbers.length];
  const result = revealed[revealed.length - 1];
  const finished = revealed.length === finalists.length;
  const stageState = rolling ? "rolling" : result ? "revealed" : "ready";

  useEffect(() => {
    if (!reel) return;

    const timer = window.setTimeout(() => setReel(null), SPIN_DURATION);
    return () => window.clearTimeout(timer);
  }, [reel]);

  function revealNextNumber() {
    if (rolling || !upcoming || savedDraw === null) return;

    const available = slots.filter((number) => !numbers.includes(number));
    const selected = drawNumber(available);
    const next = [...numbers, selected];

    try {
      window.sessionStorage.setItem(STORAGE_KEY, next.join(","));
    } catch {
      setStorageUnavailable(true);
    }

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const previews = Array.from({ length: 23 }, (_, index): number | "?" =>
        available.length > 1 ? available[index % available.length] : "?",
      );
      setReel(["?", ...previews, selected]);
    }

    setLocalDraw(next);
  }

  function resetDraw() {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      if (savedDraw) {
        setResetFailed(true);
        return;
      }
    }

    setLocalDraw([]);
    setStorageUnavailable(false);
    setResetFailed(false);
  }

  return (
    <main className={`${stageStyles.stage} ${styles.stage}`} aria-labelledby="draw-title">
      <div className={styles.layout}>
        <header className={styles.heading}>
          <p className={stageStyles.eyebrow}>Demo Day</p>
          <h1 id="draw-title">Undian Urutan Tampil</h1>
        </header>

        <div className={styles.panels}>
          <section className={styles.drawPanel} aria-labelledby="draw-finalist" data-state={stageState}>
            <div className={styles.finalist}>
              <h2 id="draw-finalist">{finalist.name}</h2>
              <p>{finalist.unit}</p>
            </div>

            <div className={styles.wheel} aria-hidden="true">
              <span className={styles.orbit} />
              <div className={styles.core}>
                <span className={styles.numberLabel}>Nomor tampil</span>
                <div className={styles.window}>
                  {reel ? (
                    <div
                      className={styles.reel}
                      style={{ "--spin-duration": `${SPIN_DURATION}ms`, "--reel-steps": reel.length - 1 } as CSSProperties}
                    >
                      {reel.map((number, index) => <span key={index} className={styles.digit}>{number}</span>)}
                    </div>
                  ) : (
                    <span key={result ?? "ready"} className={styles.digit}>{result ?? "?"}</span>
                  )}
                </div>
              </div>
              {stageState === "revealed" && localDraw && (
                <span key={revealed.length} className={styles.sparks}>
                  {SPARKS.map((style, index) => <span key={index} style={style} />)}
                </span>
              )}
            </div>

            <div className={styles.actions}>
              {finished ? (
                <p className={styles.complete}><Check aria-hidden="true" size={18} /> Semua nomor sudah diundi</p>
              ) : (
                <ButtonAILN
                  variant={rolling ? "stageOutline" : "stage"}
                  size="default"
                  disabled={savedDraw === null}
                  aria-disabled={rolling}
                  onClick={revealNextNumber}
                  onKeyDown={(event) => {
                    if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
                  }}
                >
                  <Ticket aria-hidden="true" size={18} />
                  {rolling ? "Sedang mengundi…" : result ? "Ambil nomor berikutnya" : "Ambil nomor"}
                </ButtonAILN>
              )}
              <p className={styles.nextFinalist}>
                {!rolling && result && upcoming && <>Berikutnya <span>{upcoming.name}</span></>}
              </p>
              {storageUnavailable && <p role="status" className={styles.storageNotice}>Hasil undian tersedia selama halaman ini terbuka.</p>}
            </div>
          </section>

          <section className={styles.orderPanel} aria-labelledby="order-title">
            <div className={styles.orderHeading}>
              <h2 id="order-title">Urutan tampil</h2>
              <span>{revealed.length} / {slots.length}</span>
            </div>
            <ol className={styles.orderList} role="list">
              {slots.map((number) => {
                const assigned = finalists[revealed.indexOf(number)];
                return (
                  <li key={number} value={number} data-assigned={Boolean(assigned)} data-latest={!rolling && number === result}>
                    <span className={styles.slot}>{number}</span>
                    {assigned ? assigned.name : <><span aria-hidden="true">–</span><span className="sr-only">Belum terisi</span></>}
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        <div className="sr-only" role="status" aria-atomic="true">
          {rolling && `Sedang mengundi nomor untuk ${finalist.name}.`}
          {!rolling && result && `${finalist.name} mendapat urutan tampil nomor ${result}.${finished ? " Semua nomor sudah diundi." : ""}`}
        </div>

        <div className={styles.footer}>
          <ButtonAILN variant="stageOutline" size="small" asChild>
            <Link href="/demo-day"><ArrowLeft aria-hidden="true" size={15} /> Kembali ke pengumuman</Link>
          </ButtonAILN>
          <ButtonAILN
            variant="stageOutline"
            size="small"
            disabled={rolling || numbers.length === 0}
            onClick={() => setResetOpen(true)}
          >
            <RotateCcw aria-hidden="true" size={15} /> Reset undian
          </ButtonAILN>
        </div>
        {resetFailed && <p role="alert" className={styles.storageNotice}>Undian belum bisa direset. Coba lagi.</p>}
        <AlertConfirmDialogAILN
          isOpen={resetOpen}
          alertDialogHeader="Reset undian?"
          alertDialogMessage="Semua hasil undian di tab ini akan dihapus. Undian bisa dimulai lagi dari finalis pertama."
          alertCancelLabel="Batal"
          alertConfirmLabel="Reset undian"
          onClose={() => setResetOpen(false)}
          onConfirm={resetDraw}
        />
      </div>
    </main>
  );
}
