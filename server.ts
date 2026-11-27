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
  let remaining = total - floored.reduce((acc, item) => acc + item.count, 0);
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
    const { title, subject, fileType, textContent, base64Data, mimeType } = req.body;
    const ai = getGeminiClient();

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

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: { parts: parts as never },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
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
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error) {
    console.error("Material analysis error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Material analiz edilərkən server xətası baş verdi.";
    res.status(500).json({ error: message });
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
        "For multiple_choice: exact matching option text or letter/text. For true_false: 'Doğru' or 'Yanlış'. For open: expected answer. For calculation: final answer with unit. For matching: summary of pairs.",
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

app.post("/api/ai/generate-questions", async (req, res) => {
  try {
    const { materials, questionCount, distribution, questionTypes } = req.body;
    if (!Array.isArray(materials) || materials.length === 0) {
      return res.status(400).json({ error: "Ən azı bir material seçilməlidir." });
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

    const counts = computeDifficultyCounts(totalRequested, distribution);
    const ai = getGeminiClient();

    const materialContext = materials
      .map(
        (m: { name: string; subject: string; content: string }, idx: number) =>
          `--- MƏNBƏ ${idx + 1}: ${m.name} (Fənn: ${m.subject}) ---\n${m.content}`
      )
      .join("\n\n");

    const allowedTypesDesc = (questionTypes as string[]).join(", ");

    const systemInstruction = `Sən Eduvia akademik imtahan platformasının süni intellekt sual müəllifisən.
Bütün çıxış yalnız düzgün, akademik Azərbaycan dilində olmalıdır.

MƏCBURİ QAYDALAR:
1. Sualları YALNIZ təqdim olunmuş tədris materiallarına əsaslanaraq hazırla. Heç bir halda mənbədə olmayan faktlar, qanunlar və ya uydurma səhifə/paraqraf istinadları əlavə etmə!
2. İstənilən sual sayı: ${totalRequested}. Çətinlik bölgüsü dəqiq belə olmalıdır:
   - Asan: ${counts.easy} sual
   - Orta: ${counts.medium} sual
   - Çətin: ${counts.hard} sual
3. Yalnız bu sual növlərindən istifadə et: [${allowedTypesDesc}].
   - multiple_choice: 4 variantlı test ("options" 4 elementdən ibarət olmalıdır, "correctAnswer" düzgün variantın mətni olmalıdır).
   - true_false: Doğru / Yanlış ("options" = ["Doğru", "Yanlış"], "correctAnswer" = "Doğru" və ya "Yanlış").
   - open: Açıq sual ("expectedAnswer", "gradingCriteria", "maxPoints" mütləq doldurulmalıdır).
   - matching: Uyğunlaşdırma ("matchingPairs" 3-4 cütdən ibarət olmalıdır, hər cütdə "left" və "right").
   - calculation: Hesablama məsələsi ("givenValues", "formula", "solutionSteps", "finalAnswer", "unit" mütləq doldurulmalıdır; fizika/riyaziyyat düsturları və ölçü vahidləri dəqiq olmalıdır).
4. Təkrarlanan və ya məzmunca eyni suallar yaratma.
5. Hər sual üçün qısa və aydın "explanation" (izah) və mənbədən real "sourceReference" (əgər mətn içində bölmə/səhifə qeydi varsa onu yaz, yoxdursa "Ümumi mətn" qeyd et) göstər.
6. Əgər materialın həcmi tələb olunan ${totalRequested} keyfiyyətli, təkrarsız sualı yaratmaq üçün kifayət deyilsə, "sufficientMaterial": false qoy və "warningMessage" sahəsində Azərbaycan dilində səbəbini izah et, amma yenə də mənbəyə əsaslanan maksimum mümkün etibarlı sualları yarat.`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Tədris materialları:\n\n${materialContext}\n\nYuxarıdakı qaydalara uyğun olaraq sualları JSON formatında hazırla.`,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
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
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json({
      ...parsed,
      requestedCounts: counts,
    });
  } catch (error) {
    console.error("Question generation error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Suallar yaradılarkən xəta baş verdi.";
    res.status(500).json({ error: message });
  }
});

app.post("/api/ai/regenerate-question", async (req, res) => {
  try {
    const { materials, difficulty, type, existingQuestions } = req.body;
    const ai = getGeminiClient();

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

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Mənbə materiallar:\n${materialContext}\n\nAşağıdakı mövcud suallardan fərqli, yeni 1 ədəd "${difficulty}" çətinlik səviyyəli və "${type}" tipli sual hazırla:\n${avoidList}`,
      config: {
        systemInstruction:
          "Sən Eduvia platforması üçün Azərbaycan dilində sual yaradan müəllif köməkçisisən. Yalnız mənbəyə əsaslan, uydurma məlumat və ya uydurma səhifə nömrəsi yazma.",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: questionObjectSchema,
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error) {
    console.error("Regenerate question error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Sual yenidən yaradılarkən xəta baş verdi.";
    res.status(500).json({ error: message });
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
