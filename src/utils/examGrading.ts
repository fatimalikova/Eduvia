import {
  QuestionItem,
  QuestionType,
  StudentQuestionAnswer,
} from "../types";

export function stripOptionPrefix(text: string): string {
  return text.trim().replace(/^[A-Za-z0-9]\s*[).:-]\s+/, "").trim();
}

export function formatOptionLabel(
  option: string,
  index: number,
  type: QuestionType
): string {
  const trimmed = option.trim();
  if (type !== "multiple_choice") return trimmed;
  const letter = String.fromCharCode(65 + index);
  const alreadyPrefixed = new RegExp(`^${letter}\\s*[).:-]\\s+`, "i").test(
    trimmed
  );
  return alreadyPrefixed ? trimmed : `${letter}) ${trimmed}`;
}

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function normalizeUnit(unit: string): string {
  return unit
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/\^2/g, "²")
    .replace(/\^3/g, "³");
}

function tryParseNumber(value: string): number | null {
  const cleaned = value.trim().replace(/,/g, ".").replace(/\s+/g, "");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function numbersMatch(a: string, b: string): boolean {
  const numA = tryParseNumber(a);
  const numB = tryParseNumber(b);
  if (numA === null || numB === null) return false;
  return Math.abs(numA - numB) <= 1e-6;
}

export function shuffleArrayDeterministic<T>(items: T[], seedStr: string): T[] {
  const copy = [...items];
  if (copy.length <= 1) return copy;

  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }

  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }

  // Ensure at least one item moved if all items are distinct and length >= 2
  const sameOrder = copy.every((item, idx) => item === items[idx]);
  if (sameOrder && copy.length >= 2) {
    const first = copy[0];
    copy[0] = copy[1];
    copy[1] = first;
  }
  return copy;
}

export function evaluateQuestionAnswer(
  q: QuestionItem,
  params: {
    textAnswer?: string;
    matchingMap?: Record<string, string>;
    calcUnit?: string;
    calcWork?: string;
    fallbackPoints?: number;
  }
): StudentQuestionAnswer {
  const qMax = q.maxPoints || q.points || params.fallbackPoints || 10;

  if (q.type === "multiple_choice" || q.type === "true_false") {
    const rawAns = (params.textAnswer || "").trim();
    const rawCorrect = (q.correctAnswer || "").trim();

    if (!rawAns || !rawCorrect) {
      return {
        questionId: q.id,
        answer: rawAns,
        isCorrect: false,
        earnedPoints: 0,
        maxPoints: qMax,
      };
    }

    const directMatch = normalizeText(rawAns) === normalizeText(rawCorrect);
    const strippedAns = stripOptionPrefix(rawAns);
    const strippedCorrect = stripOptionPrefix(rawCorrect);
    const strippedMatch =
      strippedAns.length > 0 &&
      strippedCorrect.length > 0 &&
      normalizeText(strippedAns) === normalizeText(strippedCorrect);

    let letterMatch = false;
    if (q.type === "multiple_choice" && /^[A-Da-d][).]?$/.test(rawCorrect)) {
      const targetLetter = rawCorrect[0].toUpperCase();
      const selectedIdx = q.options.findIndex(
        (opt) => normalizeText(opt) === normalizeText(rawAns)
      );
      if (selectedIdx >= 0) {
        letterMatch = String.fromCharCode(65 + selectedIdx) === targetLetter;
      }
    }

    const isCorrect = directMatch || strippedMatch || letterMatch;
    return {
      questionId: q.id,
      answer: rawAns,
      isCorrect,
      earnedPoints: isCorrect ? qMax : 0,
      maxPoints: qMax,
    };
  }

  if (q.type === "matching") {
    const userMap = params.matchingMap || {};
    const pairs = q.matchingPairs || [];
    const hasAnySelection = pairs.some(
      (p) => (userMap[p.left] || "").trim().length > 0
    );

    if (!hasAnySelection || pairs.length === 0) {
      return {
        questionId: q.id,
        answer: "",
        matchingAnswers: userMap,
        isCorrect: false,
        earnedPoints: 0,
        maxPoints: qMax,
      };
    }

    let matchedCount = 0;
    const formatted = pairs
      .map((p) => {
        const chosen = (userMap[p.left] || "").trim();
        if (chosen && normalizeText(chosen) === normalizeText(p.right)) {
          matchedCount += 1;
        }
        return `${p.left} → ${chosen || "Cavab verilməyib"}`;
      })
      .join("\n");

    const ratio = matchedCount / pairs.length;
    const earned = Math.round(qMax * ratio);

    return {
      questionId: q.id,
      answer: formatted,
      matchingAnswers: userMap,
      isCorrect: matchedCount === pairs.length,
      earnedPoints: earned,
      maxPoints: qMax,
    };
  }

  if (q.type === "calculation") {
    const val = (params.textAnswer || "").trim();
    const unit = (params.calcUnit || "").trim();
    const work = (params.calcWork || "").trim();
    const combined = unit ? `${val} ${unit}` : val;

    const rawExpected = (q.finalAnswer || q.correctAnswer || "").trim();
    const expectedUnit = (q.unit || "").trim();

    if (!val || !rawExpected) {
      return {
        questionId: q.id,
        answer: combined,
        calculationWork: work,
        isCorrect: false,
        earnedPoints: 0,
        maxPoints: qMax,
      };
    }

    let expectedNumPart = rawExpected;
    if (
      expectedUnit &&
      normalizeText(rawExpected).endsWith(normalizeText(expectedUnit))
    ) {
      expectedNumPart = rawExpected
        .slice(0, rawExpected.length - expectedUnit.length)
        .trim();
    }

    const expectedFull =
      expectedUnit && !normalizeText(rawExpected).includes(normalizeText(expectedUnit))
        ? `${rawExpected} ${expectedUnit}`
        : rawExpected;

    const unitIsValid =
      !expectedUnit ||
      !unit ||
      normalizeUnit(unit) === normalizeUnit(expectedUnit);

    const valueMatches =
      unitIsValid &&
      (numbersMatch(val, expectedNumPart) ||
        normalizeText(val) === normalizeText(expectedNumPart) ||
        normalizeText(combined) === normalizeText(expectedFull) ||
        normalizeText(combined) === normalizeText(q.correctAnswer || ""));

    const fullDirectMatch =
      normalizeText(val) === normalizeText(expectedFull) ||
      normalizeText(val) === normalizeText(q.correctAnswer || "");

    const isCorrect = valueMatches || (unitIsValid && fullDirectMatch);

    return {
      questionId: q.id,
      answer: combined,
      calculationWork: work,
      isCorrect,
      earnedPoints: isCorrect ? qMax : 0,
      maxPoints: qMax,
    };
  }

  // Open question
  const openText = (params.textAnswer || "").trim();
  if (!openText) {
    return {
      questionId: q.id,
      answer: "",
      isCorrect: false,
      earnedPoints: 0,
      maxPoints: qMax,
      needsManualGrading: false,
    };
  }

  return {
    questionId: q.id,
    answer: openText,
    isCorrect: undefined,
    earnedPoints: 0,
    maxPoints: qMax,
    needsManualGrading: true,
  };
}

export function formatCorrectAnswerDisplay(q?: QuestionItem): string {
  if (!q) return "—";
  if (q.type === "matching" && q.matchingPairs && q.matchingPairs.length > 0) {
    return q.matchingPairs.map((p) => `${p.left} → ${p.right}`).join("\n");
  }
  if (q.type === "calculation") {
    if (q.finalAnswer) {
      const hasUnit =
        q.unit && normalizeText(q.finalAnswer).includes(normalizeText(q.unit));
      return q.unit && !hasUnit
        ? `${q.finalAnswer} ${q.unit}`
        : q.finalAnswer;
    }
    return q.correctAnswer || "—";
  }
  if (q.type === "open") {
    return q.expectedAnswer || q.correctAnswer || "—";
  }
  return q.correctAnswer || "—";
}
