"use client";

import ButtonAILN from "@/components/buttons/ButtonAILN";
import styles from "@/components/css/DemoDayAILN.module.css";
import type { DemoDayFinalist } from "@/lib/demo-day-finalists";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Ticket } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useCallback, useEffect, useState, useSyncExternalStore } from "react";

const DISPLAY_MS = 4200;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const subscribe = () => () => {};

const confetti = Array.from({ length: 36 }, (_, index) => {
  const angle = (index * 137.5 * Math.PI) / 180;
  const distance = 0.45 + ((index * 37) % 55) / 100;
  return {
    "--burst-x": Math.cos(angle) * distance,
    "--burst-y": Math.sin(angle) * distance,
    "--burst-spin": `${(index % 2 ? 1 : -1) * (200 + (index * 31) % 320)}deg`,
    "--burst-delay": `${(index * 31) % 180}ms`,
  } as CSSProperties;
});

export default function DemoDayRevealAILN({ finalists }: { finalists: readonly DemoDayFinalist[] }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [position, setPosition] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const total = finalists.length;
  const finalist = finalists[position];
  const intro = position < 0;
  const finished = position === total;
  const revealed = Math.min(position + 1, total);

  const step = useCallback((direction: -1 | 1) => {
    setPlaying(false);
    setPosition((current) => Math.min(total, Math.max(-1, current + direction)));
  }, [total]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]")) return;

      event.preventDefault();
      if (!event.repeat) step(event.key === "ArrowLeft" ? -1 : 1);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step]);

  useEffect(() => {
    if (!playing || !finalist) return;

    function pause() {
      setPlaying(false);
    }

    function onVisibilityChange() {
      if (document.hidden) pause();
    }

    const motion = window.matchMedia(REDUCED_MOTION);
    const timer = window.setTimeout(() => {
      setPosition(position + 1);
      if (position + 1 === total) pause();
    }, DISPLAY_MS);

    document.addEventListener("visibilitychange", onVisibilityChange);
    motion.addEventListener("change", pause);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      motion.removeEventListener("change", pause);
    };
  }, [finalist, playing, position, total]);

  function togglePlayback() {
    if (intro || finished) {
      setPosition(0);
      setPlaying(!window.matchMedia(REDUCED_MOTION).matches);
    } else {
      setPlaying(!playing);
    }
  }

  return (
    <main className={styles.stage} aria-labelledby="demo-day-title">
      <div className={styles.presentation}>
        <p className={styles.eyebrow}>Pengumuman finalis</p>
        <h1 id="demo-day-title" className={styles.title}>Demo <span>Day</span></h1>

        <div id="demo-day-reveal" className={styles.frame}>
          {!intro && (
            <div aria-hidden="true" key={`transition-${position}`} className={styles.transition}>
              <span className={styles.panelTop} />
              <span className={styles.panelBottom} />
              <span className={styles.flash} />
            </div>
          )}
          {finished && (
            <div aria-hidden="true" className={styles.confetti}>
              {confetti.map((style, index) => <span key={index} style={style} />)}
            </div>
          )}
          <div key={position} className={intro ? undefined : styles.reveal}>
            {intro ? (
              <p className={styles.introText}>{total} finalis terpilih</p>
            ) : (
              <>
                {finalist && <p className={styles.caption}>Finalis</p>}
                <h2 className={styles.name}>{finalist?.name ?? "Selamat, para finalis!"}</h2>
                {finalist && <p className={styles.unit}>{finalist.unit}</p>}
                {finished && (
                  <div className={styles.drawLink}>
                    <ButtonAILN variant="stage" asChild>
                      <Link href="/demo-day/undian">
                        <Ticket aria-hidden="true" size={18} /> Ambil Nomor Undian
                      </Link>
                    </ButtonAILN>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="sr-only" role="status" aria-atomic="true">
          {finalist && `Finalis ${revealed} dari ${total}. ${finalist.name}, ${finalist.unit}.`}
          {finished && "Pengumuman selesai. Selamat kepada seluruh finalis."}
        </div>

        <div className={styles.controls}>
          <div className={styles.progress}>
            <div aria-hidden="true" className={styles.segments}>
              {finalists.map(({ name }, index) => <span key={name} data-revealed={index < revealed} />)}
            </div>
            <span className={styles.counter} aria-label={`${revealed} dari ${total} finalis ditampilkan`}>
              {String(revealed).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
          </div>
          <div className={styles.buttons}>
            <ButtonAILN variant="stageOutline" size="rating" disabled={!hydrated || intro} aria-label="Slide sebelumnya" aria-keyshortcuts="ArrowLeft" aria-controls="demo-day-reveal" onClick={() => step(-1)}>
              <ChevronLeft aria-hidden="true" size={19} />
            </ButtonAILN>
            <ButtonAILN variant={finished ? "stageOutline" : "stage"} width="full" disabled={!hydrated} aria-controls="demo-day-reveal" onClick={togglePlayback}>
              {intro ? <><Play aria-hidden="true" size={16} fill="currentColor" /><span className={styles.playbackLabel}>Mulai pengumuman</span></>
                : finished ? <><RotateCcw aria-hidden="true" size={16} /> Putar ulang</>
                : playing ? <><Pause aria-hidden="true" size={16} /> Jeda</>
                : <><Play aria-hidden="true" size={16} /> Lanjutkan</>}
            </ButtonAILN>
            <ButtonAILN variant="stageOutline" size="rating" disabled={!hydrated || finished} aria-label="Slide berikutnya" aria-keyshortcuts="ArrowRight" aria-controls="demo-day-reveal" onClick={() => step(1)}>
              <ChevronRight aria-hidden="true" size={19} />
            </ButtonAILN>
          </div>
          <noscript><p className={styles.unit}>Aktifkan JavaScript untuk memutar pengumuman.</p></noscript>
        </div>
      </div>
    </main>
  );
}
