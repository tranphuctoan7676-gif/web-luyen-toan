import toan6 from "../../content/curriculum/toan-6.json";
import toan7 from "../../content/curriculum/toan-7.json";
import toan8 from "../../content/curriculum/toan-8.json";
import toan9 from "../../content/curriculum/toan-9.json";

export type Strand = "so-dai-so" | "hinh-hoc-do-luong" | "thong-ke-xac-suat";

export type Lesson = { id: string; number: number; title: string; page: number };
export type Chapter = {
  id: string;
  code: string;
  title: string;
  strand: Strand;
  volume: number;
  lessons: Lesson[];
};
export type Curriculum = {
  subject: string;
  grade: number;
  book: string;
  bookName: string;
  source: string;
  chapters: Chapter[];
};

export const STRAND_LABELS: Record<Strand, string> = {
  "so-dai-so": "Số và Đại số",
  "hinh-hoc-do-luong": "Hình học và Đo lường",
  "thong-ke-xac-suat": "Thống kê và Xác suất",
};

const CURRICULA: Record<number, Curriculum> = {
  6: toan6 as Curriculum,
  7: toan7 as Curriculum,
  8: toan8 as Curriculum,
  9: toan9 as Curriculum,
};

export const SUPPORTED_GRADES = Object.keys(CURRICULA).map(Number);

export function getCurriculum(grade: number): Curriculum | undefined {
  return CURRICULA[grade];
}

export function findLesson(grade: number, number: number) {
  for (const chapter of getCurriculum(grade)?.chapters ?? []) {
    const lesson = chapter.lessons.find((l) => l.number === number);
    if (lesson) return { chapter, lesson };
  }
  return undefined;
}

export function findChapter(grade: number, code: string) {
  return getCurriculum(grade)?.chapters.find((c) => c.code.toLowerCase() === code.toLowerCase());
}
