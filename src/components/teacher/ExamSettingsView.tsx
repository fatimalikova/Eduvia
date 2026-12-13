import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  RefreshCw,
  Rocket,
  Save,
} from "lucide-react";
import { ExamItem } from "../../types";

interface ExamSettingsViewProps {
  exam: ExamItem;
  onSaveDraft: (updated: ExamItem) => void;
  onPublish: (updated: ExamItem) => void;
  onPreview: (updated: ExamItem) => void;
  onBackToQuestions: () => void;
}

export function ExamSettingsView({
  exam,
  onSaveDraft,
  onPublish,
  onPreview,
  onBackToQuestions,
}: ExamSettingsViewProps) {
  const [form, setForm] = useState<ExamItem>({ ...exam });
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const questionCount = form.questions.length;
  const recommendedMinutes = Math.max(10, Math.round(questionCount * 1.8));
  const totalPoints = questionCount * form.pointsPerQuestion;

  const updateField = <K extends keyof ExamItem>(key: K, value: ExamItem[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "pointsPerQuestion") {
        const pts = Number(value);
        next.totalPoints = questionCount * pts;
        next.questions = prev.questions.map((q) => ({
          ...q,
          points: pts,
          ...(q.maxPoints !== undefined ? { maxPoints: pts } : {}),
        }));
      }
      return next;
    });
  };

  const handleModeChange = (mode: "manual" | "recommended") => {
    setForm((prev) => ({
      ...prev,
      timeMode: mode,
      durationMinutes:
        mode === "recommended" ? recommendedMinutes : prev.durationMinutes,
    }));
  };

  const regenerateCode = () => {
    const code = `EDV-${Math.floor(1000 + Math.random() * 9000)}`;
    updateField("code", code);
  };

  const copyCode = () => {
    navigator.clipboard?.writeText(form.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const buildSynced = (status?: ExamItem["status"]): ExamItem => ({
    ...form,
    totalPoints,
    status: status ?? form.status,
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#343033] tracking-tight">
            İmtahan parametrləri
          </h1>
          <p className="text-sm text-[#81777A] mt-1">
            İmtahanın adını, tarix cədvəlini, vaxt rejimini, bal hesablanmasını və giriş kodunu tənzimləyin.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToQuestions}
          className="text-sm font-medium text-[#552C3A] hover:underline self-start sm:self-auto"
        >
          Suallara qayıt ({questionCount} sual)
        </button>
      </div>

      {notice && (
        <div className="p-4 rounded-xl bg-[#EBF3EE] border border-[#47765D]/30 text-sm text-[#47765D] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* General Info */}
          <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-4">
            <h2 className="text-lg font-semibold text-[#343033]">
              Əsas məlumatlar
            </h2>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#343033]">
                İmtahanın adı
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] text-sm text-[#343033]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Fənn
                </label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => updateField("subject", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] text-sm text-[#343033]"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Sinif
                </label>
                <input
                  type="text"
                  value={form.grade}
                  onChange={(e) => updateField("grade", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] text-sm text-[#343033]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#343033]">
                İmtahan haqqında məlumat
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                className="w-full p-3 rounded-lg border border-[#E8E1DB] text-sm text-[#343033]"
              />
            </div>
          </section>

          {/* Schedule & Time Configuration */}
          <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-5">
            <h2 className="text-lg font-semibold text-[#343033]">
              Tarix və vaxt tənzimləmələri
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleModeChange("manual")}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  form.timeMode === "manual"
                    ? "border-[#552C3A] bg-[#F2E7E8]/60"
                    : "border-[#E8E1DB] hover:bg-[#FAF8F5]"
                }`}
              >
                <p className="text-sm font-semibold text-[#343033]">
                  Müəllim vaxtı özü təyin edir
                </p>
                <p className="text-xs text-[#81777A] mt-1">
                  Dəqiqə əsaslı müddəti sərbəst şəkildə daxil edin.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange("recommended")}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  form.timeMode === "recommended"
                    ? "border-[#552C3A] bg-[#F2E7E8]/60"
                    : "border-[#E8E1DB] hover:bg-[#FAF8F5]"
                }`}
              >
                <p className="text-sm font-semibold text-[#343033]">
                  Sistem sual sayına əsasən vaxt tövsiyə edir
                </p>
                <p className="text-xs text-[#552C3A] mt-1 tabular-nums">
                  Tövsiyə edilən müddət ({questionCount} sual):{" "}
                  {recommendedMinutes} dəqiqə
                </p>
              </button>
            </div>

            {form.timeMode === "recommended" && (
              <div className="p-3.5 rounded-xl bg-[#F2E7E8]/60 text-xs text-[#552C3A]">
                Sistem {questionCount} sual üçün{" "}
                <strong className="tabular-nums">
                  {recommendedMinutes} dəqiqə
                </strong>{" "}
                tövsiyə edir. İstəsəniz aşağıdakı sahədən bu dəyəri redaktə edə bilərsiniz.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Başlama tarixi
                </label>
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => updateField("startDate", e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#E8E1DB] text-sm tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Başlama saatı
                </label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => updateField("startTime", e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#E8E1DB] text-sm tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  İmtahan müddəti (dəq)
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.durationMinutes}
                  onChange={(e) =>
                    updateField(
                      "durationMinutes",
                      Math.max(1, parseInt(e.target.value || "1", 10))
                    )
                  }
                  className="px-3 py-2 rounded-lg border border-[#E8E1DB] text-sm font-semibold text-[#552C3A] tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Bitmə tarixi
                </label>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => updateField("endDate", e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#E8E1DB] text-sm tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Bitmə saatı
                </label>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => updateField("endTime", e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#E8E1DB] text-sm tabular-nums"
                />
              </div>
            </div>
          </section>

          {/* Scoring & Access Code */}
          <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-5">
            <h2 className="text-lg font-semibold text-[#343033]">
              Qiymətləndirmə, giriş kodu və təhlükəsizlik
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Sual sayı
                </label>
                <input
                  type="number"
                  readOnly
                  value={questionCount}
                  className="px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FAF8F5] text-sm tabular-nums text-[#81777A]"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Hər sualın balı
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.pointsPerQuestion}
                  onChange={(e) =>
                    updateField(
                      "pointsPerQuestion",
                      Math.max(1, parseInt(e.target.value || "1", 10))
                    )
                  }
                  className="px-3 py-2 rounded-lg border border-[#E8E1DB] text-sm font-semibold tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Ümumi bal
                </label>
                <input
                  type="number"
                  readOnly
                  value={totalPoints}
                  className="px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FAF8F5] text-sm font-semibold text-[#552C3A] tabular-nums"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs text-[#81777A] block">
                  İmtahan kodu
                </span>
                <span className="font-mono text-xl font-semibold text-[#552C3A] tracking-wider">
                  {form.code}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-xs font-medium text-[#343033]"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#47765D]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? "Kopyalandı" : "Kodu kopyala"}</span>
                </button>
                <button
                  type="button"
                  onClick={regenerateCode}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-xs font-medium text-[#343033]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Yenilə</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-1">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span className="text-sm text-[#343033]">
                  Tam ekran rejimini tələb et və çıxışları qeyd et
                </span>
                <input
                  type="checkbox"
                  checked={form.securitySettings.requireFullscreen}
                  onChange={(e) =>
                    updateField("securitySettings", {
                      ...form.securitySettings,
                      requireFullscreen: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#552C3A]"
                />
              </label>
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span className="text-sm text-[#343033]">
                  Səhifə və brauzer vərəqi dəyişməsini qeydə al
                </span>
                <input
                  type="checkbox"
                  checked={form.securitySettings.detectTabSwitch}
                  onChange={(e) =>
                    updateField("securitySettings", {
                      ...form.securitySettings,
                      detectTabSwitch: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#552C3A]"
                />
              </label>
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span className="text-sm text-[#343033]">
                  Mətni seçmə və kopyalama məhdudiyyətini aktivləşdir
                </span>
                <input
                  type="checkbox"
                  checked={form.securitySettings.restrictCopy}
                  onChange={(e) =>
                    updateField("securitySettings", {
                      ...form.securitySettings,
                      restrictCopy: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#552C3A]"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Sticky Exam Summary (4 cols) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-5">
          <h2 className="text-lg font-semibold text-[#343033]">
            İmtahan xülasəsi
          </h2>

          <div className="flex flex-col divide-y divide-[#E8E1DB] text-sm">
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-[#81777A]">Fənn və sinif</span>
              <span className="font-medium text-[#343033]">
                {form.subject} · {form.grade}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-[#81777A]">Sual sayı</span>
              <span className="font-medium text-[#343033] tabular-nums">
                {questionCount} sual
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-[#81777A]">Hər sual / Ümumi bal</span>
              <span className="font-medium text-[#552C3A] tabular-nums">
                {form.pointsPerQuestion} / {totalPoints} bal
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-[#81777A]">Müddət</span>
              <span className="font-medium text-[#343033] tabular-nums">
                {form.durationMinutes} dəqiqə
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-[#81777A]">İmtahan kodu</span>
              <span className="font-mono font-semibold text-[#552C3A]">
                {form.code}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-[#81777A]">Başlama — Bitmə</span>
              <span className="text-xs font-medium text-[#343033] text-right tabular-nums">
                {form.startDate} {form.startTime} — {form.endDate} {form.endTime}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                const published = buildSynced("active");
                setForm(published);
                onPublish(published);
                setNotice(
                  `İmtahan dərc edildi! Şagirdlər "${published.code}" kodu ilə qoşula bilərlər.`
                );
              }}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Rocket className="w-4 h-4" />
              <span>İmtahanı dərc et</span>
            </button>

            <button
              type="button"
              onClick={() => onPreview(buildSynced())}
              className="w-full py-2.5 px-4 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#F2E7E8] text-sm font-medium text-[#343033] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Eye className="w-4 h-4 text-[#552C3A]" />
              <span>İmtahana önizləmə</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const draft = buildSynced("draft");
                setForm(draft);
                onSaveDraft(draft);
                setNotice("İmtahan qaralama kimi yadda saxlanıldı.");
              }}
              className="w-full py-2.5 px-4 rounded-lg border border-[#E8E1DB] bg-[#FAF8F5] hover:bg-[#F4EFE8] text-sm font-medium text-[#343033] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4 text-[#81777A]" />
              <span>Qaralama kimi saxla</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
