import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { ExamItem, ExamSubmission, UserProfile } from "../../types";

interface ExamJoinViewProps {
  exams: ExamItem[];
  submissions?: ExamSubmission[];
  student?: UserProfile;
  onStartExam: (exam: ExamItem) => void;
  onCancel: () => void;
}

export function ExamJoinView({
  exams,
  submissions = [],
  student,
  onStartExam,
  onCancel,
}: ExamJoinViewProps) {
  const [codeInput, setCodeInput] = useState("EDV-9042");
  const [validationState, setValidationState] = useState<{
    status: "idle" | "error" | "not_started" | "expired" | "success";
    message?: string;
    exam?: ExamItem;
  }>({ status: "idle" });

  const handleCheckCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) {
      setValidationState({
        status: "error",
        message: "Kod düzgün deyil",
      });
      return;
    }

    const found = exams.find(
      (ex) => ex.code.toUpperCase() === cleaned && ex.status !== "draft"
    );

    if (!found) {
      setValidationState({
        status: "error",
        message: "Kod düzgün deyil",
      });
      return;
    }

    if (found.status === "scheduled") {
      setValidationState({
        status: "not_started",
        message: "İmtahan hələ başlamayıb",
        exam: found,
      });
      return;
    }

    if (found.status === "completed") {
      setValidationState({
        status: "expired",
        message: "İmtahanın vaxtı bitib",
        exam: found,
      });
      return;
    }

    if (student) {
      const existingSub = submissions.find(
        (s) =>
          s.examId === found.id &&
          (s.studentId === student.id || s.studentName === student.fullName)
      );
      if (existingSub?.status === "Xaric edilib") {
        setValidationState({
          status: "error",
          message:
            "Qayda pozuntusu səbəbindən bu imtahandan xaric edilmisiniz. Təkrar giriş məhdudlaşdırılıb.",
          exam: found,
        });
        return;
      }
      if (existingSub) {
        setValidationState({
          status: "error",
          message:
            'Siz bu imtahanı artıq tamamlamısınız. Nəticənizə "Nəticələrim" bölməsindən baxa bilərsiniz.',
          exam: found,
        });
        return;
      }
    }

    setValidationState({
      status: "success",
      message: "İmtahana giriş uğurludur",
      exam: found,
    });
  };

  return (
    <div className="max-w-xl mx-auto py-4 flex flex-col gap-6">
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 sm:p-8 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#F2E7E8] text-[#552C3A] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-[#343033]">
              İmtahana qoşul
            </h1>
            <p className="text-sm text-[#81777A]">
              Müəlliminizin paylaşdığı imtahan kodunu daxil edin
            </p>
          </div>
        </div>

        <form onSubmit={handleCheckCode} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="exam-code-field"
              className="text-sm font-medium text-[#343033]"
            >
              İmtahan kodunu daxil edin
            </label>
            <input
              id="exam-code-field"
              type="text"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value);
                setValidationState({ status: "idle" });
              }}
              placeholder="Məsələn: EDV-9042"
              className="w-full px-4 py-3 rounded-xl border border-[#E8E1DB] bg-[#FAF8F5] focus:bg-[#FFFFFF] focus:border-[#552C3A] focus:outline-none font-mono text-lg tracking-wider uppercase text-[#552C3A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#81777A]">
            <span>Nümunə kodlar:</span>
            {exams
              .filter((e) => e.status !== "draft")
              .map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setCodeInput(ex.code);
                    setValidationState({ status: "idle" });
                  }}
                  className="font-mono text-[#552C3A] hover:underline"
                >
                  {ex.code} (
                  {ex.status === "active"
                    ? "Aktiv"
                    : ex.status === "scheduled"
                    ? "Başlamayıb"
                    : "Bitib"}
                  )
                </button>
              ))}
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="flex-1 min-h-[44px] py-2.5 px-4 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Davam et</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="py-2.5 px-4 rounded-lg border border-[#E8E1DB] text-sm font-medium text-[#343033] hover:bg-[#FAF8F5]"
            >
              Geri
            </button>
          </div>
        </form>

        {/* Validation Messages */}
        {validationState.status === "error" && (
          <div className="p-4 rounded-xl bg-[#F8EDEE] border border-[#B34D52]/30 text-sm text-[#B34D52] flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{validationState.message}</span>
          </div>
        )}

        {(validationState.status === "not_started" ||
          validationState.status === "expired") && (
          <div className="p-4 rounded-xl bg-[#F9F3EA] border border-[#B47B35]/35 text-sm text-[#B47B35] flex items-center gap-2.5">
            <Clock className="w-4 h-4 shrink-0" />
            <span>{validationState.message}</span>
          </div>
        )}

        {/* Start Confirmation Screen */}
        {validationState.status === "success" && validationState.exam && (
          <div className="pt-5 border-t border-[#E8E1DB] flex flex-col gap-5">
            <div className="p-3.5 rounded-xl bg-[#EBF3EE] border border-[#47765D]/30 text-sm text-[#47765D] flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{validationState.message}</span>
            </div>

            <div className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E8E1DB] flex flex-col gap-3">
              <h2 className="text-lg font-semibold text-[#343033]">
                {validationState.exam.title}
              </h2>
              <p className="text-sm text-[#81777A]">
                {validationState.exam.description}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div>
                  <span className="text-[#81777A] block">Fənn</span>
                  <span className="font-medium text-[#343033]">
                    {validationState.exam.subject}
                  </span>
                </div>
                <div>
                  <span className="text-[#81777A] block">Müddət</span>
                  <span className="font-medium text-[#343033] tabular-nums">
                    {validationState.exam.durationMinutes} dəqiqə
                  </span>
                </div>
                <div>
                  <span className="text-[#81777A] block">Sual sayı</span>
                  <span className="font-medium text-[#343033] tabular-nums">
                    {validationState.exam.questions.length} sual
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F2E7E8]/60 text-xs text-[#552C3A] flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                İmtahan başladıqdan sonra brauzer vərəqini dəyişmək, pəncərədən çıxmaq, tam ekran rejimini tərk etmək və ya kopyalama/tərtibatçı alətlərindən istifadə etmək imtahanın dərhal dayandırılmasına və müəllimə bildiriş göndərilməsinə səbəb olacaq.
              </span>
            </div>

            <button
              type="button"
              onClick={() => onStartExam(validationState.exam!)}
              className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-semibold transition-colors"
            >
              İmtahana başla
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
