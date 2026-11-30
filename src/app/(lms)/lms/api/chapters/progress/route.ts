import { getChapterSurveyDetails } from "@/apis/chapter-surveys";
import { getChapterTasks } from "@/apis/chapter-tasks";
import { getChapterTests } from "@/apis/chapter-tests";
import type { ChapterProgressItem } from "@/apis/chapters";
import { getChapterMaterials } from "@/apis/learnings";
import { CHAPTER_TEST_KIND_LABEL } from "@/lib/chapter-evaluation";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const chapterId = body?.chapter_id;

  if (!Number.isInteger(chapterId) || chapterId <= 0) {
    return NextResponse.json(
      { message: "Invalid chapter_id" },
      { status: 400 },
    );
  }

  try {
    const [tests, materials, tasks, surveyResult] = await Promise.all([
      getChapterTests(chapterId),
      getChapterMaterials(chapterId),
      getChapterTasks({ chapterId }),
      getChapterSurveyDetails(chapterId),
    ]);

    const items: ChapterProgressItem[] = [];

    // Order matches the learning flow and backend done_tasks/total_tasks rules
    // (pre-test, active materials, active practice tasks, post-test, chapter survey).
    for (const test of tests.filter((t) => t.kind === "pre_test")) {
      const label = CHAPTER_TEST_KIND_LABEL[test.kind];
      items.push({
        key: `test-${test.id}`,
        kind: "pre_test",
        category: label,
        title: test.name,
        status: test.submitted
          ? "done"
          : !test.available
            ? "locked"
            : "todo",
        status_label: test.submitted
          ? test.score !== null
            ? `Selesai · ${test.score}%`
            : "Selesai"
          : !test.available
            ? "Terkunci"
            : "Belum dikerjakan",
        test_id: test.id,
      });
    }

    for (const material of [...materials].sort(
      (a, b) => a.order_index - b.order_index,
    )) {
      items.push({
        key: `material-${material.id}`,
        kind: "material",
        category: "Materi",
        title: material.title,
        status: material.completed ? "done" : "todo",
        status_label: material.completed ? "Sudah dibaca" : "Belum dibaca",
      });
    }

    for (const task of [...tasks].sort(
      (a, b) => a.order_index - b.order_index,
    )) {
      const status =
        task.my_status === "approved"
          ? "done"
          : task.my_status === "on_review"
            ? "on_review"
            : task.my_status === "rejected"
              ? "rejected"
              : "todo";
      const statusLabel =
        task.my_status === "approved"
          ? "Disetujui"
          : task.my_status === "on_review"
            ? "Menunggu review"
            : task.my_status === "rejected"
              ? "Perlu revisi"
              : "Belum dikerjakan";

      items.push({
        key: `task-${task.id}`,
        kind: "task",
        category: "Tugas",
        title: task.name,
        status,
        status_label: statusLabel,
      });
    }

    for (const test of tests.filter((t) => t.kind === "post_test")) {
      const label = CHAPTER_TEST_KIND_LABEL[test.kind];
      items.push({
        key: `test-${test.id}`,
        kind: "post_test",
        category: label,
        title: test.name,
        status: test.submitted
          ? "done"
          : !test.available
            ? "locked"
            : "todo",
        status_label: test.submitted
          ? test.score !== null
            ? `Selesai · ${test.score}%`
            : "Selesai"
          : !test.available
            ? "Terkunci"
            : "Belum dikerjakan",
        test_id: test.id,
      });
    }

    if (surveyResult.kind === "ok") {
      const survey = surveyResult.data;
      const submitted = Boolean(survey.response);
      items.push({
        key: `survey-${chapterId}`,
        kind: "survey",
        category: "Survei",
        title: "Survei evaluasi chapter",
        status: submitted ? "done" : !survey.available ? "locked" : "todo",
        status_label: submitted
          ? "Selesai"
          : !survey.available
            ? "Belum dibuka"
            : "Belum diisi",
      });
    }

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json(
      { message: "Rincian langkah belum dapat dimuat." },
      { status: 500 },
    );
  }
}
