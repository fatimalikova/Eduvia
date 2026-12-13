import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "25mb" }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY mühit dəyişəni tapılmadı.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function safeParseJson<T>(rawText: string | undefined, fallback: T): T {
  if (!rawText) return fallback;
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const startObj = cleaned.indexOf("{");
    const endObj = cleaned.lastIndexOf("}");
    if (startObj !== -1 && endObj > startObj) {
      return JSON.parse(cleaned.slice(startObj, endObj + 1)) as T;
    }
    throw new Error("Süni intellekt cavabı düzgün JSON formatında oxunmadı.");
  }
}

function extractErrorDetails(error: unknown): { status: number; rawMessage: string } {
  const raw = error instanceof Error ? error.message : String(error || "");
  let status = 500;
  let msg = raw;

  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.code) status = Number(parsed.error.code) || 500;
    if (parsed?.error?.message) msg = String(parsed.error.message);
  } catch {
    if (raw.includes("503") || raw.includes("UNAVAILABLE")) status = 503;
    else if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED")) status = 429;
    else if (raw.includes("403") || raw.includes("PERMISSION_DENIED")) status = 403;
    else if (raw.includes("400") || raw.includes("API_KEY_INVALID")) status = 400;
  }
  return { status, rawMessage: msg };
}

function formatAzerbaijaniError(error: unknown): { status: number; message: string } {
  const { status, rawMessage } = extractErrorDetails(error);
  const lower = rawMessage.toLowerCase();

  if (status === 503 || lower.includes("high demand") || lower.includes("unavailable")) {
    return {
      status: 503,
      message:
        "Süni intellekt xidmətində hazırda müvəqqəti yüklənmə var. Zəhmət olmasa bir neçə saniyə sonra yenidən cəhd edin.",
    };
  }
  if (status === 429 || lower.includes("quota") || lower.includes("exhausted")) {
    return {
      status: 429,
      message:
        "Sorğu limiti müvəqqəti olaraq dolub. Zəhmət olmasa bir qədər gözləyib yenidən cəhd edin.",
    };
  }
  if (status === 403 || status === 400 || lower.includes("api key") || lower.includes("api_key")) {
    return {
      status,
      message:
        "API açarı etibarsızdır və ya icazə xətası yarandı. Settings > Secrets bölməsindən API açarını yoxlayın.",
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage || "Server xətası baş verdi.",
  };
}

async function generateWithResilience<T>(
  buildParams: (model: string, useThinking: boolean) => Parameters<GoogleGenAI["models"]["generateContent"]>[0]
): Promise<T> {
  const ai = getGeminiClient();
  const attempts: Array<{ model: string; useThinking: boolean; delayMs: number }> = [
    { model: "gemini-4-hydrogen", useThinking: true, delayMs: 0 },
    { model: "gemini-4-hydrogen", useThinking: true, delayMs: 900 },
    { model: "gemini-4-hydrogen", useThinking: true, delayMs: 1800 },
    { model: "gemini-3.1-flash-lite", useThinking: false, delayMs: 600 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      const response = await ai.models.generateContent(
        buildParams(attempt.model, attempt.useThinking)
      );
      return safeParseJson<T>(response.text, {} as T);
    } catch (err) {
      lastError = err;
      const { status, rawMessage } = extractErrorDetails(err);
      const isTransient =
        status === 503 ||
        status === 429 ||
        status >= 500 ||
        rawMessage.toLowerCase().includes("high demand") ||
        rawMessage.toLowerCase().includes("unavailable");
      if (!isTransient) {
        throw err;
      }
      console.warn(
        `Gemini transient error (${attempt.model}, status ${status}): ${rawMessage}`
      );
    }
  }
  throw lastError;
}

function computeDifficultyCounts(
  total: number,
  dist: { easy: number; medium: number; hard: number }
) {
  const raw = [
    { key: "easy" as const, exact: (total * dist.easy) / 100 },
    { key: "medium" as const, exact: (total * dist.medium) / 100 },
    { key: "hard" as const, exact: (total * dist.hard) / 100 },
  ];
  const floored = raw.map((item) => ({
    key: item.key,
    count: Math.floor(item.exact),
    remainder: item.exact - Math.floor(item.exact),
  }));
  const remaining = total - floored.reduce((acc, item) => acc + item.count, 0);
  floored.sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < remaining; i++) {
    floored[i % floored.length].count += 1;
  }
  const result = { easy: 0, medium: 0, hard: 0 };
  for (const item of floored) {
    result[item.key] = item.count;
  }
  return result;
}

app.post("/api/ai/analyze-material", async (req, res) => {
  try {
    const { title, subject, fileType, textContent, base64Data, mimeType } =
      req.body;

    const promptText = `Sən Azərbaycan dilində çalışan akademik təhsil platforması Eduvia-nın material analiz modulusan.
Materialın adı: "${title}"
Fənn: "${subject}"
Format: "${fileType}"

Bu materialı diqqətlə təhlil et və yalnız faktiki məzmuna əsaslanaraq aşağıdakı JSON formatında cavab ver:
1. extractedSummary: Materialın Azərbaycan dilində qısa, dəqiq akademik xülasəsi (2-3 cümlə).
2. topics: Materialda əhatə olunan əsas mövzuların siyahısı (3-6 bənd).
3. pageOrSectionCount: Təxmini səhifə və ya bölmə sayı (tam ədəd).
4. estimatedQuestionCapacity: Bu materialdan uydurma olmadan etibarlı şəkildə hazırlana biləcək maksimum sual sayı (tam ədəd).
5. extractedText: Materialın əsas mətni, tərifləri, qanunları və düsturları (Azərbaycan dilində oxunaqlı və strukturlaşdırılmış şəkildə).`;

    const parts: Array<Record<string, unknown>> = [];
    if (base64Data && mimeType) {
      parts.push({
        inlineData: {
          mimeType,
          data: base64Data,
        },
      });
    }
    if (textContent && textContent.trim().length > 0) {
      parts.push({ text: `Materialın mətni:\n${textContent.slice(0, 40000)}` });
    }
    parts.push({ text: promptText });

    const parsed = await generateWithResilience<Record<string, unknown>>(
      (model, useThinking) => ({
        model,
        contents: { parts: parts as never },
        config: {
          ...(useThinking
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              extractedSummary: { type: Type.STRING },
              topics: { type: Type.ARRAY, items: { type: Type.STRING } },
              pageOrSectionCount: { type: Type.INTEGER },
              estimatedQuestionCapacity: { type: Type.INTEGER },
              extractedText: { type: Type.STRING },
            },
            required: [
              "extractedSummary",
              "topics",
              "pageOrSectionCount",
              "estimatedQuestionCapacity",
              "extractedText",
            ],
          },
        },
      })
    );

    res.json(parsed);
  } catch (error) {
    console.error("Material analysis error:", error);
    const { status, message } = formatAzerbaijaniError(error);
    res.status(status).json({ error: message });
  }
});

const questionObjectSchema = {
  type: Type.OBJECT,
  properties: {
    type: {
      type: Type.STRING,
      description:
        "One of: multiple_choice, true_false, open, matching, calculation",
    },
    difficulty: {
      type: Type.STRING,
      description: "One of: Asan, Orta, Çətin",
    },
    text: { type: Type.STRING },
    options: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "For multiple_choice: 4 options. For true_false: ['Doğru', 'Yanlış']. Empty array for others.",
    },
    correctAnswer: {
      type: Type.STRING,
      description:
        "For multiple_choice: exact matching option text. For true_false: 'Doğru' or 'Yanlış'. For open: expected answer. For calculation: final answer with unit. For matching: summary of pairs.",
    },
    explanation: { type: Type.STRING },
    sourceMaterialName: { type: Type.STRING },
    sourceReference: {
      type: Type.STRING,
      description:
        "Actual section, paragraph, or page reference present in the source material. Never fabricate page numbers if absent.",
    },
    expectedAnswer: { type: Type.STRING },
    gradingCriteria: { type: Type.STRING },
    maxPoints: { type: Type.INTEGER },
    matchingPairs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          left: { type: Type.STRING },
          right: { type: Type.STRING },
        },
        required: ["left", "right"],
      },
    },
    givenValues: { type: Type.STRING },
    formula: { type: Type.STRING },
    solutionSteps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    finalAnswer: { type: Type.STRING },
    unit: { type: Type.STRING },
  },
  required: [
    "type",
    "difficulty",
    "text",
    "options",
    "correctAnswer",
    "explanation",
    "sourceMaterialName",
    "sourceReference",
  ],
};

interface GeneratedBatchResponse {
  sufficientMaterial?: boolean;
  warningMessage?: string;
  questions?: Array<Record<string, unknown>>;
}

app.post("/api/ai/generate-questions", async (req, res) => {
  try {
    const { materials, questionCount, distribution, questionTypes } = req.body;
    if (!Array.isArray(materials) || materials.length === 0) {
      return res
        .status(400)
        .json({ error: "Ən azı bir material seçilməlidir." });
    }
    const totalRequested = Number(questionCount);
    if (!Number.isFinite(totalRequested) || totalRequested < 1) {
      return res.status(400).json({ error: "Sual sayı düzgün deyil." });
    }
    const sumPct =
      Number(distribution?.easy || 0) +
      Number(distribution?.medium || 0) +
      Number(distribution?.hard || 0);
    if (sumPct !== 100) {
      return res
        .status(400)
        .json({ error: "Çətinlik səviyyələrinin cəmi 100% olmalıdır." });
    }

    const totalCounts = computeDifficultyCounts(totalRequested, distribution);

    const materialContext = materials
      .map(
        (m: { name: string; subject: string; content: string }, idx: number) =>
          `--- MƏNBƏ ${idx + 1}: ${m.name} (Fənn: ${m.subject}) ---\n${
            m.content || m.name
          }`
      )
      .join("\n\n");

    const allowedTypesDesc = (questionTypes as string[]).join(", ");

    // Split into clean batches of up to 12 questions so large counts never truncate or time out
    const batchSize = 12;
    const numBatches = Math.ceil(totalRequested / batchSize);
    const batches: Array<{
      easy: number;
      medium: number;
      hard: number;
      total: number;
    }> = [];

    let remE = totalCounts.easy;
    let remM = totalCounts.medium;
    let remH = totalCounts.hard;

    for (let b = 0; b < numBatches; b++) {
      const target =
        b === numBatches - 1
          ? remE + remM + remH
          : Math.min(batchSize, remE + remM + remH);
      const bTotal = remE + remM + remH;
      let bE = b === numBatches - 1 ? remE : Math.round((remE / bTotal) * target);
      let bM = b === numBatches - 1 ? remM : Math.round((remM / bTotal) * target);
      let bH = target - bE - bM;
      if (bH < 0) {
        bM = Math.max(0, bM + bH);
        bH = 0;
      }
      if (bH > remH) {
        const diff = bH - remH;
        bH = remH;
        if (remE - bE >= diff) bE += diff;
        else bM += diff;
      }
      remE -= bE;
      remM -= bM;
      remH -= bH;
      batches.push({ easy: bE, medium: bM, hard: bH, total: bE + bM + bH });
    }

    const allQuestions: Array<Record<string, unknown>> = [];
    let sufficientMaterial = true;
    const warnings: string[] = [];

    for (const batch of batches) {
      const avoidPrompt =
        allQuestions.length > 0
          ? `\n\nArtıq yaradılmış suallar (bunları təkrarlama):\n${allQuestions
              .map((q, idx) => `${idx + 1}. ${String(q.text || "")}`)
              .join("\n")}`
          : "";

      const systemInstruction = `Sən Eduvia akademik imtahan platformasının süni intellekt sual müəllifisən.
Bütün çıxış yalnız düzgün, akademik Azərbaycan dilində olmalıdır.

MƏCBURİ QAYDALAR:
1. Sualları YALNIZ təqdim olunmuş tədris materiallarına əsaslanaraq hazırla. Heç bir halda mənbədə olmayan faktlar, qanunlar və ya uydurma səhifə/paraqraf istinadları əlavə etmə!
2. Bu mərhələdə yaradılacaq sual sayı: ${batch.total}. Çətinlik bölgüsü dəqiq belə olmalıdır:
   - Asan: ${batch.easy} sual
   - Orta: ${batch.medium} sual
   - Çətin: ${batch.hard} sual
3. Yalnız bu sual növlərindən istifadə et: [${allowedTypesDesc}].
   - multiple_choice: 4 variantlı test ("options" 4 elementdən ibarət olmalıdır, "correctAnswer" düzgün variantın mətni olmalıdır).
   - true_false: Doğru / Yanlış ("options" = ["Doğru", "Yanlış"], "correctAnswer" = "Doğru" və ya "Yanlış").
   - open: Açıq sual ("expectedAnswer", "gradingCriteria", "maxPoints" mütləq doldurulmalıdır).
   - matching: Uyğunlaşdırma ("matchingPairs" 3-4 cütdən ibarət olmalıdır, hər cütdə "left" və "right").
   - calculation: Hesablama məsələsi ("givenValues", "formula", "solutionSteps", "finalAnswer", "unit" mütləq doldurulmalıdır; fizika/riyaziyyat düsturları və ölçü vahidləri dəqiq olmalıdır).
4. Təkrarlanan və ya məzmunca eyni suallar yaratma.
5. Hər sual üçün qısa və aydın "explanation" (izah) və mənbədən real "sourceReference" (əgər mətn içində bölmə/səhifə qeydi varsa onu yaz, yoxdursa "Ümumi mətn" qeyd et) göstər.
6. Əgər materialın həcmi tələb olunan ${batch.total} keyfiyyətli, təkrarsız sualı yaratmaq üçün kifayət deyilsə, "sufficientMaterial": false qoy və "warningMessage" sahəsində Azərbaycan dilində səbəbini izah et, amma yenə də mənbəyə əsaslanan mümkün etibarlı sualları yarat.`;

      const parsed = await generateWithResilience<GeneratedBatchResponse>(
        (model, useThinking) => ({
          model,
          contents: `Tədris materialları:\n\n${materialContext}${avoidPrompt}\n\nYuxarıdakı qaydalara uyğun olaraq sualları JSON formatında hazırla.`,
          config: {
            systemInstruction,
            ...(useThinking
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                sufficientMaterial: { type: Type.BOOLEAN },
                warningMessage: { type: Type.STRING },
                questions: {
                  type: Type.ARRAY,
                  items: questionObjectSchema,
                },
              },
              required: ["sufficientMaterial", "warningMessage", "questions"],
            },
          },
        })
      );

      if (parsed.sufficientMaterial === false) {
        sufficientMaterial = false;
        if (parsed.warningMessage) {
          warnings.push(parsed.warningMessage);
        }
      }
      if (Array.isArray(parsed.questions)) {
        allQuestions.push(...parsed.questions);
      }
    }

    res.json({
      sufficientMaterial,
      warningMessage: warnings[0] || "",
      questions: allQuestions,
      requestedCounts: totalCounts,
    });
  } catch (error) {
    console.error("Question generation error:", error);
    const { status, message } = formatAzerbaijaniError(error);
    res.status(status).json({ error: message });
  }
});

app.post("/api/ai/regenerate-question", async (req, res) => {
  try {
    const { materials, difficulty, type, existingQuestions } = req.body;

    const materialContext = (materials || [])
      .map(
        (m: { name: string; subject: string; content: string }, idx: number) =>
          `--- MƏNBƏ ${idx + 1}: ${m.name} (${m.subject}) ---\n${m.content}`
      )
      .join("\n\n");

    const avoidList = (existingQuestions || [])
      .slice(0, 20)
      .map((q: string, i: number) => `${i + 1}. ${q}`)
      .join("\n");

    const parsed = await generateWithResilience<Record<string, unknown>>(
      (model, useThinking) => ({
        model,
        contents: `Mənbə materiallar:\n${materialContext}\n\nAşağıdakı mövcud suallardan fərqli, yeni 1 ədəd "${difficulty}" çətinlik səviyyəli və "${type}" tipli sual hazırla:\n${avoidList}`,
        config: {
          systemInstruction:
            "Sən Eduvia platforması üçün Azərbaycan dilində sual yaradan müəllif köməkçisisən. Yalnız mənbəyə əsaslan, uydurma məlumat və ya uydurma səhifə nömrəsi yazma.",
          ...(useThinking
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
          responseMimeType: "application/json",
          responseSchema: questionObjectSchema,
        },
      })
    );

    res.json(parsed);
  } catch (error) {
    console.error("Regenerate question error:", error);
    const { status, message } = formatAzerbaijaniError(error);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Eduvia server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
