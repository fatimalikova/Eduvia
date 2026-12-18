import * as XLSX from "xlsx";
import { ExamItem, ExamSubmission } from "../types";
import { formatCorrectAnswerDisplay } from "./examGrading";

function sanitizeFilename(input: string): string {
  return input
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "_");
}

function autoFitColumns(rows: Record<string, unknown>[]): XLSX.ColInfo[] {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    let maxLen = key.length;
    for (const row of rows) {
      const value = row[key];
      const text = value === null || value === undefined ? "" : String(value);
      const longestLine = text
        .split("\n")
        .reduce((max, line) => Math.max(max, line.length), 0);
      if (longestLine > maxLen) {
        maxLen = longestLine;
      }
    }
    return { wch: Math.min(Math.max(maxLen + 3, 12), 48) };
  });
}

function getTodayStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function exportResultsToExcel(
  submissions: ExamSubmission[],
  exams: ExamItem[],
  filterLabel?: string
): void {
  const workbook = XLSX.utils.book_new();

  // Sheet 1: Student results summary table
  const summaryRows = submissions.map((sub, index) => {
    const correctCount = sub.answers.filter((a) => a.isCorrect === true).length;
    const pendingCount = sub.answers.filter((a) => a.needsManualGrading).length;
    const wrongCount = sub.answers.length - correctCount - pendingCount;

    return {
      "№": index + 1,
      "Şagirdin adı": sub.studentName,
      "Sinif / Qrup": sub.studentGrade,
      "İmtahanın adı": sub.examTitle,
      "Fənn": sub.subject,
      "Toplanan bal": sub.totalScore,
      "Maksimum bal": sub.maxScore,
      "Faiz (%)": sub.percentage,
      "Düzgün cavab": correctCount,
      "Səhv cavab": wrongCount,
      "Gözləmədə olan sual": pendingCount,
      "İstifadə olunan vaxt (dəq)": sub.durationUsedMinutes,
      "Təhvil tarixi": sub.submittedAt,
      "Status": sub.status,
      "Təhlükəsizlik pozuntusu sayı": sub.securityEvents.length,
      "Xaric edilmə səbəbi": sub.terminationReason || "",
      "Müəllim rəyi": sub.generalFeedback || "",
    };
  });

  const resultsSheet = XLSX.utils.json_to_sheet(summaryRows);
  resultsSheet["!cols"] = autoFitColumns(summaryRows);
  XLSX.utils.book_append_sheet(workbook, resultsSheet, "Şagird nəticələri");

  // Sheet 2: Class overview metrics
  const totalCount = submissions.length;
  const avgPct =
    totalCount > 0
      ? Number(
          (
            submissions.reduce((sum, s) => sum + s.percentage, 0) / totalCount
          ).toFixed(1)
        )
      : 0;
  const highestPct =
    totalCount > 0 ? Math.max(...submissions.map((s) => s.percentage)) : 0;
  const lowestPct =
    totalCount > 0 ? Math.min(...submissions.map((s) => s.percentage)) : 0;
  const passCount = submissions.filter((s) => s.percentage >= 50).length;
  const passRate = totalCount > 0 ? Math.round((passCount / totalCount) * 100) : 0;
  const expelledCount = submissions.filter(
    (s) => s.status === "Xaric edilib"
  ).length;
  const pendingOpenAnswers = submissions.reduce(
    (sum, s) => sum + s.answers.filter((a) => a.needsManualGrading).length,
    0
  );

  const statsRows = [
    { "Göstərici": "Əhatə dairəsi", "Dəyər": filterLabel || "Bütün imtahanlar" },
    { "Göstərici": "Çıxarış tarixi", "Dəyər": getTodayStamp() },
    { "Göstərici": "Cəmi nəticə sayı", "Dəyər": totalCount },
    { "Göstərici": "Orta bal (%)", "Dəyər": avgPct },
    { "Göstərici": "Ən yüksək nəticə (%)", "Dəyər": highestPct },
    { "Göstərici": "Ən aşağı nəticə (%)", "Dəyər": lowestPct },
    { "Göstərici": "Müvəffəqiyyət faizi (%)", "Dəyər": passRate },
    { "Göstərici": "Xaric edilən şagird sayı", "Dəyər": expelledCount },
    { "Göstərici": "Yoxlama gözləyən açıq sual", "Dəyər": pendingOpenAnswers },
  ];

  const statsSheet = XLSX.utils.json_to_sheet(statsRows);
  statsSheet["!cols"] = autoFitColumns(statsRows);
  XLSX.utils.book_append_sheet(workbook, statsSheet, "Ümumi statistika");

  // Sheet 3: Question-by-question breakdown
  const detailRows: Record<string, string | number>[] = [];
  for (const sub of submissions) {
    const exam = exams.find((e) => e.id === sub.examId);
    sub.answers.forEach((ans, idx) => {
      const q = exam?.questions.find((item) => item.id === ans.questionId);
      const statusText = ans.needsManualGrading
        ? "Gözləmədə"
        : ans.isCorrect
        ? "Düzgün"
        : ans.earnedPoints > 0
        ? "Qismən düzgün"
        : "Səhv";

      detailRows.push({
        "Şagirdin adı": sub.studentName,
        "İmtahanın adı": sub.examTitle,
        "Sual №": q?.number || idx + 1,
        "Çətinlik": q?.difficulty || "",
        "Sual mətni": q?.text || "Sual",
        "Şagirdin cavabı": ans.answer || "Cavab verilməyib",
        "Düzgün cavab": formatCorrectAnswerDisplay(q),
        "Qazanılan bal": ans.earnedPoints,
        "Maksimum bal": ans.maxPoints,
        "Status": statusText,
        "Müəllim rəyi": ans.teacherFeedback || "",
      });
    });
  }

  if (detailRows.length > 0) {
    const detailSheet = XLSX.utils.json_to_sheet(detailRows);
    detailSheet["!cols"] = autoFitColumns(detailRows);
    XLSX.utils.book_append_sheet(workbook, detailSheet, "Sual təfərrüatları");
  }

  const labelPart = filterLabel
    ? `_${sanitizeFilename(filterLabel)}`
    : "_Butun_imtahanlar";
  const fileName = `Eduvia_Neticeler${labelPart}_${getTodayStamp()}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}

export function exportSingleSubmissionToExcel(
  submission: ExamSubmission,
  exams: ExamItem[]
): void {
  const workbook = XLSX.utils.book_new();
  const exam = exams.find((e) => e.id === submission.examId);

  const overviewRows = [
    { "Sahə": "Şagirdin adı", "Məlumat": submission.studentName },
    { "Sahə": "Sinif / Qrup", "Məlumat": submission.studentGrade },
    { "Sahə": "İmtahanın adı", "Məlumat": submission.examTitle },
    { "Sahə": "Fənn", "Məlumat": submission.subject },
    { "Sahə": "Təhvil tarixi", "Məlumat": submission.submittedAt },
    {
      "Sahə": "İstifadə olunan vaxt (dəq)",
      "Məlumat": submission.durationUsedMinutes,
    },
    { "Sahə": "Toplanan bal", "Məlumat": submission.totalScore },
    { "Sahə": "Maksimum bal", "Məlumat": submission.maxScore },
    { "Sahə": "Faiz (%)", "Məlumat": submission.percentage },
    { "Sahə": "Status", "Məlumat": submission.status },
    {
      "Sahə": "Təhlükəsizlik pozuntusu sayı",
      "Məlumat": submission.securityEvents.length,
    },
    {
      "Sahə": "Xaric edilmə səbəbi",
      "Məlumat": submission.terminationReason || "",
    },
    { "Sahə": "Ümumi müəllim rəyi", "Məlumat": submission.generalFeedback || "" },
  ];

  const overviewSheet = XLSX.utils.json_to_sheet(overviewRows);
  overviewSheet["!cols"] = autoFitColumns(overviewRows);
  XLSX.utils.book_append_sheet(workbook, overviewSheet, "Ümumi məlumat");

  const answerRows = submission.answers.map((ans, idx) => {
    const q = exam?.questions.find((item) => item.id === ans.questionId);
    const statusText = ans.needsManualGrading
      ? "Gözləmədə"
      : ans.isCorrect
      ? "Düzgün"
      : ans.earnedPoints > 0
      ? "Qismən düzgün"
      : "Səhv";

    return {
      "Sual №": q?.number || idx + 1,
      "Çətinlik": q?.difficulty || "",
      "Sual mətni": q?.text || "Sual",
      "Şagirdin cavabı": ans.answer || "Cavab verilməyib",
      "Həll gedişatı": ans.calculationWork || "",
      "Düzgün cavab": formatCorrectAnswerDisplay(q),
      "Qazanılan bal": ans.earnedPoints,
      "Maksimum bal": ans.maxPoints,
      "Status": statusText,
      "Müəllim rəyi": ans.teacherFeedback || "",
    };
  });

  const answerSheet = XLSX.utils.json_to_sheet(answerRows);
  answerSheet["!cols"] = autoFitColumns(answerRows);
  XLSX.utils.book_append_sheet(workbook, answerSheet, "Cavablar");

  const fileName = `Eduvia_${sanitizeFilename(
    submission.studentName
  )}_${sanitizeFilename(submission.examTitle)}_${getTodayStamp()}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}
