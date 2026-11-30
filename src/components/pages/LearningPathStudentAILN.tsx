"use client";

import type { ChapterDetail, ChapterProgressItem } from "@/apis/chapters";
import ButtonAILN from "@/components/buttons/ButtonAILN";
import Tabs from "@/components/navigations/Tabs";
import PageContainerAILN from "@/components/pages/PageContainerAILN";
import PageHeaderAILN from "@/components/titles/PageHeaderAILN";
import {
  formatChapterDuration,
  formatChapterSessionDate,
} from "@/lib/date-time-manipulation";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  BrainCircuit,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Lightbulb,
  ListChecks,
  LockKeyhole,
  MapPin,
  Monitor,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const cardStyles = [
  { surface: "bg-[#fbe5ee]", icon: BrainCircuit },
  { surface: "bg-[#e3f3f8]", icon: Bot },
  { surface: "bg-[#faf6d5]", icon: Lightbulb },
  { surface: "bg-[#ddf5e7]", icon: Sparkles },
];

function progressItemHref(
  item: ChapterProgressItem,
  projectId: string,
  chapterId: number,
): string | null {
  if (item.status === "locked") return null;
  const base = `/${projectId}/student`;
  if ((item.kind === "pre_test" || item.kind === "post_test") && item.test_id) {
    return `${base}/chapter-tests/${item.test_id}`;
  }
  if (item.kind === "material") {
    return `${base}/learning-path/${chapterId}#materi`;
  }
  if (item.kind === "task") {
    return `${base}/learning-path/${chapterId}#tugas-praktik`;
  }
  if (item.kind === "survey") {
    return `${base}/learning-path/${chapterId}?survey=1`;
  }
  return `${base}/learning-path/${chapterId}`;
}

function ProgressItemIcon({
  status,
}: {
  status: ChapterProgressItem["status"];
}) {
  if (status === "done") {
    return (
      <span
        aria-hidden="true"
        className="flex size-5 shrink-0 items-center justify-center rounded-full bg-claude text-white dark:bg-lime-bright dark:text-forest-deep"
      >
        <Check className="size-3" />
      </span>
    );
  }
  if (status === "on_review") {
    return (
      <span
        aria-hidden="true"
        className="flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
      >
        <Clock3 className="size-3" />
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span
        aria-hidden="true"
        className="flex size-5 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-300"
      >
        <AlertCircle className="size-3" />
      </span>
    );
  }
  if (status === "locked") {
    return (
      <span
        aria-hidden="true"
        className="flex size-5 shrink-0 items-center justify-center rounded-full bg-black/5 text-gray-400 dark:bg-white/10 dark:text-gray-500"
      >
        <LockKeyhole className="size-3" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="size-5 shrink-0 rounded-full border border-gray-300 bg-card-1 dark:border-white/20 dark:bg-transparent"
    />
  );
}

function progressBadgeClass(status: ChapterProgressItem["status"]): string {
  if (status === "done") {
    return "bg-hijau-t text-claude dark:bg-claude/20 dark:text-lime-bright";
  }
  if (status === "on_review") {
    return "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300";
  }
  if (status === "rejected") {
    return "bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300";
  }
  if (status === "locked") {
    return "bg-black/5 text-gray-500 dark:bg-white/10 dark:text-gray-400";
  }
  return "bg-card-1 text-gray-600 dark:bg-card-2 dark:text-gray-400";
}

function ChapterCard({
  chapter,
  chapterNumber,
  projectId,
}: {
  chapter: ChapterDetail;
  chapterNumber: number;
  projectId: string;
}) {
  const locked = chapter.locked;
  const completed = chapter.progress === "completed";
  const canExpand = !locked && chapter.total_tasks > 0;
  const [expanded, setExpanded] = useState(false);
  const [items, setItems] = useState<ChapterProgressItem[] | null>(null);
  const [loadingItems, setLoadingItems] = useState(false);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const panelId = `chapter-progress-${chapter.id}`;

  const loadProgressItems = async () => {
    setLoadingItems(true);
    setItemsError(null);
    try {
      const response = await fetch("/api/chapters/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapter_id: chapter.id }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(payload?.items)) {
        throw new Error(
          payload?.message ?? "Rincian langkah belum dapat dimuat.",
        );
      }
      setItems(payload.items as ChapterProgressItem[]);
    } catch {
      setItemsError("Rincian langkah belum dapat dimuat.");
    } finally {
      setLoadingItems(false);
    }
  };

  const handleToggleExpand = () => {
    if (!canExpand) return;
    const next = !expanded;
    setExpanded(next);
    if (next && items === null && !loadingItems) {
      void loadProgressItems();
    }
  };

  const palette = cardStyles[(chapterNumber - 1) % cardStyles.length];
  const Illustration = palette.icon;
  const status = locked
    ? "Terkunci"
    : completed
      ? "Langkah selesai"
      : chapter.progress === "in_progress"
        ? "Sedang berjalan"
        : "Belum dimulai";
  const darkStatusTone = locked
    ? "dark:text-gray-400"
    : completed || chapter.progress === "in_progress"
      ? "dark:text-lime-bright"
      : "dark:text-gray-300";
  const action = locked
    ? "Mulai chapter"
    : completed
      ? "Buka kembali"
      : chapter.progress === "in_progress"
        ? "Lanjutkan"
        : "Mulai chapter";

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-dashboard-border bg-card-1 transition-shadow hover:shadow-lg hover:shadow-forest-deep/5 dark:hover:shadow-black/20">
      <div
        className={`relative flex min-h-[310px] flex-1 flex-col overflow-hidden p-5 dark:bg-card-2 sm:p-6 ${palette.surface}`}
      >
        <div className="pointer-events-none absolute -right-9 -top-10 h-44 w-44 rounded-full border border-black/5 bg-white/20 dark:hidden" />
        <div className="relative z-10 flex items-start justify-between gap-3">
          <span className="rounded-full bg-black/5 px-3 py-1 text-xs font-medium text-gray-800 dark:border dark:border-dashboard-border dark:bg-card-1 dark:text-gray-300">
            Level {chapter.level_number} · Chapter{" "}
            {String(chapterNumber).padStart(2, "0")}
          </span>
          <span
            className={`rounded-full bg-white/65 px-3 py-1 text-xs font-medium text-gray-800 dark:border dark:border-dashboard-border dark:bg-card-1 ${darkStatusTone}`}
          >
            {status}
          </span>
        </div>

        <div className="pointer-events-none absolute right-5 top-[4.5rem] flex h-24 w-24 rotate-[-9deg] items-center justify-center rounded-lg border border-white/80 bg-white/55 text-forest-deep shadow-[0_16px_28px_rgba(6,35,25,0.12)] dark:border-dashboard-border dark:bg-card-1 dark:text-lime-bright dark:shadow-none sm:right-7 sm:h-28 sm:w-28">
          <Illustration
            className="h-12 w-12 rotate-[9deg] stroke-[1.4] sm:h-14 sm:w-14"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 mt-9 max-w-[calc(100%-6rem)] sm:max-w-[calc(100%-7rem)]">
          <h2 className="font-headline text-xl font-medium leading-tight text-gray-950 dark:text-white sm:text-2xl">
            {chapter.name}
          </h2>
          <p className="mt-2 line-clamp-3 text-sm leading-5 text-gray-600 dark:text-gray-400">
            {chapter.description ||
              "Pelajari materi dan selesaikan tugas di chapter ini."}
          </p>
        </div>

        <div className="relative z-10 mt-auto grid gap-x-4 gap-y-2 pt-6 text-xs text-gray-700 dark:text-gray-300 sm:grid-cols-2">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
            {formatChapterSessionDate(chapter.session_date)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {formatChapterDuration(chapter.duration_minutes)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Monitor className="h-4 w-4 shrink-0" aria-hidden="true" />
            {chapter.method === "online" ? "Online" : "Tatap muka"}
          </span>
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {chapter.location_name?.trim() || "Lokasi belum tersedia"}
            </span>
          </span>
        </div>

        <div className="relative z-10 mt-5">
          {canExpand ? (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={handleToggleExpand}
              className="-mx-2 block w-[calc(100%+1rem)] cursor-pointer rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-black/[0.04] focus-visible:outline-2 focus-visible:outline-claude dark:hover:bg-white/[0.05] dark:focus-visible:outline-lime-bright"
            >
              <div className="mb-2 flex items-center justify-between gap-2 text-xs text-gray-700 dark:text-gray-300">
                <span>Progres langkah belajar</span>
                <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                  {chapter.done_tasks}/{chapter.total_tasks}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </span>
              </div>
              <progress
                value={chapter.done_tasks}
                max={chapter.total_tasks || 1}
                aria-label={`Progres ${chapter.name}`}
                className="block h-2 w-full overflow-hidden rounded-full accent-forest-deep [&::-webkit-progress-bar]:bg-black/10 [&::-webkit-progress-value]:bg-forest-deep dark:[&::-webkit-progress-bar]:bg-white/10 dark:[&::-webkit-progress-value]:bg-lime-bright [&::-moz-progress-bar]:bg-forest-deep dark:[&::-moz-progress-bar]:bg-lime-bright"
              />
            </button>
          ) : (
            <>
              <div className="mb-2 flex items-center justify-between text-xs text-gray-700 dark:text-gray-300">
                <span>Progres langkah belajar</span>
                <span className="font-medium tabular-nums">
                  {chapter.done_tasks}/{chapter.total_tasks}
                </span>
              </div>
              <progress
                value={chapter.done_tasks}
                max={chapter.total_tasks || 1}
                aria-label={`Progres ${chapter.name}`}
                className="h-2 w-full overflow-hidden rounded-full accent-forest-deep [&::-webkit-progress-bar]:bg-black/10 [&::-webkit-progress-value]:bg-forest-deep dark:[&::-webkit-progress-bar]:bg-white/10 dark:[&::-webkit-progress-value]:bg-lime-bright [&::-moz-progress-bar]:bg-forest-deep dark:[&::-moz-progress-bar]:bg-lime-bright"
              />
            </>
          )}
        </div>
      </div>

      {canExpand && expanded && (
        <div
          id={panelId}
          className="border-t border-dashboard-border bg-card-2 px-5 py-3.5 dark:bg-card-1 sm:px-6"
        >
          {loadingItems ? (
            <ul className="space-y-2.5" aria-label="Memuat rincian langkah">
              {Array.from({ length: Math.min(chapter.total_tasks, 4) }).map(
                (_, index) => (
                  <li
                    key={index}
                    className="flex items-center justify-between gap-3 py-1"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span className="size-5 shrink-0 animate-pulse rounded-full bg-dashboard-border" />
                      <span className="h-3.5 w-40 max-w-full animate-pulse rounded-lg bg-dashboard-border" />
                    </div>
                    <span className="h-5 w-16 shrink-0 animate-pulse rounded-full bg-dashboard-border" />
                  </li>
                ),
              )}
            </ul>
          ) : itemsError ? (
            <div className="flex items-center justify-between gap-3 text-xs text-gray-600 dark:text-gray-400">
              <span>{itemsError}</span>
              <button
                type="button"
                onClick={() => void loadProgressItems()}
                className="shrink-0 cursor-pointer font-medium text-claude underline-offset-4 hover:underline dark:text-lime-bright"
              >
                Coba lagi
              </button>
            </div>
          ) : items && items.length > 0 ? (
            <ul className="divide-y divide-dashboard-border/70">
              {items.map((item) => {
                const href = progressItemHref(item, projectId, chapter.id);
                const rowContent = (
                  <>
                    <ProgressItemIcon status={item.status} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {item.category}
                      </p>
                      <p className="truncate text-xs font-medium text-gray-900 dark:text-gray-100">
                        {item.title}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${progressBadgeClass(item.status)}`}
                    >
                      {item.status_label}
                    </span>
                  </>
                );

                return (
                  <li key={item.key} className="py-1 first:pt-0 last:pb-0">
                    {href ? (
                      <Link
                        href={href}
                        className="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-card-1 focus-visible:outline-2 focus-visible:outline-claude dark:hover:bg-card-2 dark:focus-visible:outline-lime-bright"
                      >
                        {rowContent}
                      </Link>
                    ) : (
                      <div className="flex items-center gap-2.5 py-2 opacity-75">
                        {rowContent}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Belum ada langkah belajar di chapter ini.
            </p>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-dashboard-border px-5 py-4 sm:px-6">
        <span className="inline-flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          {locked ? (
            <LockKeyhole className="h-4 w-4" />
          ) : completed ? (
            <Check className="h-4 w-4 text-claude dark:text-lime-bright" />
          ) : (
            <ListChecks className="h-4 w-4" />
          )}
          {locked
            ? "Dikunci oleh admin"
            : `${chapter.done_tasks} dari ${chapter.total_tasks} selesai`}
        </span>
        {locked ? (
          <ButtonAILN
            type="button"
            variant="dark"
            disabled
            title="Chapter dikunci oleh admin"
          >
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            Mulai chapter
          </ButtonAILN>
        ) : (
          <ButtonAILN asChild variant="dark">
            <Link href={`/${projectId}/student/learning-path/${chapter.id}`}>
              {action}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </ButtonAILN>
        )}
      </div>
    </article>
  );
}

export default function LearningPathStudentAILN({
  chapters,
  projectId,
}: {
  chapters: ChapterDetail[];
  projectId: string;
}) {
  const [levelFilter, setLevelFilter] = useState<number | "all">("all");
  const levels = [
    ...new Map(
      chapters.map((chapter) => [chapter.level_number, chapter.level_name]),
    ),
  ].sort(([a], [b]) => a - b);
  const visibleChapters =
    levelFilter === "all"
      ? chapters
      : chapters.filter((chapter) => chapter.level_number === levelFilter);

  return (
    <PageContainerAILN>
      <div className="flex w-full min-w-0 flex-col gap-6 pb-10">
        <PageHeaderAILN
          title="Alur Belajar"
          desc="Pilih chapter untuk melihat langkah belajar dan videonya."
        />

        <Tabs<number | "all">
          ariaLabel="Filter level chapter"
          value={levelFilter}
          onValueChange={setLevelFilter}
          items={[
            { value: "all", label: "Semua chapter" },
            ...levels.map(([levelNumber, levelName]) => ({
              value: levelNumber,
              label: `Level ${levelNumber} · ${levelName}`,
            })),
          ]}
        />

        {visibleChapters.length > 0 ? (
          <div className="grid items-start gap-5 md:grid-cols-2">
            {visibleChapters.map((chapter) => (
              <ChapterCard
                key={chapter.id}
                chapter={chapter}
                chapterNumber={
                  chapters.findIndex((item) => item.id === chapter.id) + 1
                }
                projectId={projectId}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashboard-border bg-card-1 px-6 py-12 text-center text-sm text-gray-500">
            Belum ada chapter yang dijadwalkan untuk group kamu.
          </div>
        )}

        <div className="flex flex-col gap-4 rounded-lg border border-dashboard-border bg-card-1 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <div className="text-xs font-medium tracking-widest text-claude uppercase dark:text-lime-bright">
              Latihan di luar chapter
            </div>
            <h2 className="mt-1 font-headline text-lg font-medium text-gray-900 dark:text-white">
              Terapkan skill lewat use case
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Latihan dari Champion tersedia di halaman Latihan AI.
            </p>
          </div>
          <ButtonAILN asChild variant="outline" shrink={false}>
            <Link href={`/${projectId}/student/skill-practice`}>
              Buka Latihan AI
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </ButtonAILN>
        </div>
      </div>
    </PageContainerAILN>
  );
}
