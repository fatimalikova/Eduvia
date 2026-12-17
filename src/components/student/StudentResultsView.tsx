import React from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MessageSquare,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { ExamItem, ExamSubmission, UserProfile } from "../../types";
import { formatCorrectAnswerDisplay } from "../../utils/examGrading";

interface StudentResultsViewProps {
  user: UserProfile;
  exams: ExamItem[];
  submissions: ExamSubmission[];
  selectedSubmissionId: string | null;
  onSelectSubmission: (id: string | null) => void;
}

export function StudentResultsView({
  user,
  exams,
  submissions,
  selectedSubmissionId,
  onSelectSubmission,
}: StudentResultsViewProps) {
  const mySubmissions = submissions.filter(
    (s) => s.studentId === user.id || s.studentName === user.fullName
  );

  const selected = mySubmissions.find((s) => s.id === selectedSubmissionId);

  if (selected) {
    const exam = exams.find((e) => e.id === selected.examId);
    const correctCount = selected.answers.filter(
      (a) => a.isCorrect === true
    ).length;
    const pendingCount = selected.answers.filter(
      (a) => a.needsManualGrading
    ).length;
    const wrongCount = selected.answers.length - correctCount - pendingCount;

    return (
      <div className="flex flex-col gap-6">
        <button
          type="button"
          onClick={() => onSelectSubmission(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#552C3A] hover:underline self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Nəticələrimə qayıt</span>
        </button>

        <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#81777A]">
              {selected.subject} · {selected.submittedAt} · {selected.status}
            </p>
            <h1 className="text-2xl font-semibold text-[#343033] mt-1">
              {selected.examTitle}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-6 shrink-0">
            <div className="text-right">
              <span className="text-xs text-[#81777A] block">Ümumi bal</span>
              <span className="text-2xl font-semibold text-[#552C3A] tabular-nums">
                {selected.totalScore} / {selected.maxScore}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-[#81777A] block">Faiz</span>
              <span className="text-2xl font-semibold text-[#47765D] tabular-nums">
                {selected.percentage}%
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-[#81777A] block">
                Düzgün / Səhv{pendingCount > 0 ? " / Gözləmədə" : ""}
              </span>
              <span className="text-base font-semibold text-[#343033] tabular-nums">
                {correctCount} / {wrongCount}
                {pendingCount > 0 ? ` / ${pendingCount}` : ""}
              </span>
            </div>
          </div>
        </section>

        {selected.status === "Xaric edilib" && (
          <section className="bg-[#F8EDEE] rounded-2xl border border-[#B34D52]/35 p-5 flex items-start gap-3 text-sm text-[#B34D52]">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <p className="font-semibold">
                Qayda pozuntusu səbəbindən imtahandan xaric edildiniz və nəticə ləğv edildi (0 bal)
              </p>
              {selected.terminationReason && (
                <p className="text-xs text-[#504447]">
                  <strong>Səbəb:</strong> {selected.terminationReason}
                </p>
              )}
              <p className="text-xs text-[#81777A]">
                Bu hadisə barədə müəlliminizə bildiriş göndərilib.
              </p>
            </div>
          </section>
        )}

        {pendingCount > 0 && (
          <section className="bg-[#F9F3EA] rounded-2xl border border-[#B47B35]/35 p-4 flex items-center gap-3 text-sm text-[#B47B35]">
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              Bu imtahanda açıq sual balı <strong>Gözləmədə</strong> olan {pendingCount} sual var. Müəllim bal verdikdən sonra verilən bal ümumi nəticənizin üzərinə əlavə olunacaq.
            </span>
          </section>
        )}

        {selected.generalFeedback && (
          <section className="bg-[#F2E7E8]/70 rounded-2xl border border-[#B58A91]/40 p-5 flex items-start gap-3">
            <MessageSquare className="w-5 h-5 text-[#552C3A] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#552C3A]">
                Müəllim rəyi
              </p>
              <p className="text-sm text-[#343033] mt-1">
                {selected.generalFeedback}
              </p>
            </div>
          </section>
        )}

        <section className="flex flex-col gap-4">
          {selected.answers.map((ans, idx) => {
            const q = exam?.questions.find((item) => item.id === ans.questionId);
            const isPending = Boolean(ans.needsManualGrading);
            const isPartial =
              !isPending && ans.isCorrect === false && ans.earnedPoints > 0;
            const statusTone = isPending || isPartial
              ? "text-[#B47B35]"
              : ans.isCorrect
              ? "text-[#47765D]"
              : "text-[#B34D52]";

            const answerBoxStyle = isPending || isPartial
              ? "bg-[#F9F3EA]/70 border-[#B47B35]/35"
              : ans.isCorrect
              ? "bg-[#EBF3EE]/40 border-[#47765D]/30"
              : ans.answer
              ? "bg-[#F8EDEE]/50 border-[#B34D52]/30"
              : "bg-[#FAF8F5] border-[#E8E1DB]";

            return (
              <article
                key={ans.questionId}
                className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-3"
              >
                <div className="flex items-center justify-between text-xs pb-2 border-b border-[#E8E1DB]">
                  <span className="font-semibold text-[#552C3A] tabular-nums">
                    Sual #{q?.number || idx + 1}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-semibold tabular-nums ${statusTone}`}
                  >
                    {isPending ? (
                      <Clock className="w-3.5 h-3.5" />
                    ) : ans.isCorrect || isPartial ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isPending
                        ? `Gözləmədə (maks. ${ans.maxPoints} bal)`
                        : `${ans.earnedPoints} / ${ans.maxPoints} bal · ${
                            ans.isCorrect
                              ? "Düzgün"
                              : isPartial
                              ? "Qismən düzgün"
                              : "Səhv"
                          }`}
                    </span>
                  </span>
                </div>

                <p className="text-sm font-medium text-[#343033]">
                  {q?.text || "Sual"}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className={`p-3 rounded-xl border ${answerBoxStyle}`}>
                    <span className="text-xs text-[#81777A] block mb-1">
                      Sizin cavabınız
                    </span>
                    <p
                      className={`whitespace-pre-line ${
                        ans.answer ? "text-[#343033]" : "text-[#81777A] italic"
                      }`}
                    >
                      {ans.answer || "Cavab verilməyib"}
                    </p>
                    {ans.calculationWork && (
                      <p className="text-xs text-[#504447] mt-2 pt-2 border-t border-[#E8E1DB]/80 whitespace-pre-line">
                        <strong className="text-[#343033]">Həll gedişatı:</strong>{" "}
                        {ans.calculationWork}
                      </p>
                    )}
                  </div>
                  <div className="p-3 rounded-xl bg-[#EBF3EE]/60 border border-[#47765D]/25">
                    <span className="text-xs text-[#47765D] block mb-1">
                      Düzgün cavab
                    </span>
                    <p className="text-[#343033] whitespace-pre-line">
                      {formatCorrectAnswerDisplay(q)}
                    </p>
                  </div>
                </div>

                {q?.explanation && (
                  <p className="text-xs text-[#81777A]">
                    <strong className="text-[#343033]">İzah:</strong>{" "}
                    {q.explanation}
                  </p>
                )}

                {ans.teacherFeedback && (
                  <p className="text-xs text-[#552C3A] bg-[#F2E7E8]/60 p-3 rounded-lg">
                    <strong>Müəllim rəyi:</strong> {ans.teacherFeedback}
                  </p>
                )}
              </article>
            );
          })}
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#343033] tracking-tight">
          Nəticələrim
        </h1>
        <p className="text-sm text-[#81777A] mt-1">
          Tamamladığınız imtahanların balları, düzgün cavab statistikası və müəllim rəyləri.
        </p>
      </div>

      {mySubmissions.length === 0 ? (
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-12 text-center text-sm text-[#81777A]">
          Hələ tamamlanmış imtahan nəticəniz yoxdur.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {mySubmissions.map((sub) => {
            const correctCount = sub.answers.filter(
              (a) => a.isCorrect === true
            ).length;
            const pendingCount = sub.answers.filter(
              (a) => a.needsManualGrading
            ).length;
            const wrongCount = sub.answers.length - correctCount - pendingCount;
            return (
              <article
                key={sub.id}
                className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-[#81777A]">
                      {sub.subject} · {sub.submittedAt}
                    </p>
                    {sub.status === "Xaric edilib" && (
                      <span className="text-[11px] font-semibold text-[#B34D52] bg-[#F8EDEE] px-2 py-0.5 rounded-md shrink-0">
                        Xaric edilib
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-semibold text-[#343033] mt-1">
                    {sub.examTitle}
                  </h2>
                  {sub.status === "Xaric edilib" && sub.terminationReason && (
                    <p className="text-xs text-[#B34D52] mt-1 line-clamp-2">
                      {sub.terminationReason}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2 py-3 border-y border-[#E8E1DB] text-xs">
                  <div>
                    <span className="text-[#81777A] block">Ümumi bal</span>
                    <span className="font-semibold text-[#552C3A] tabular-nums">
                      {sub.totalScore}/{sub.maxScore}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#81777A] block">Faiz</span>
                    <span className="font-semibold text-[#343033] tabular-nums">
                      {sub.percentage}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[#81777A] block">Düzgün</span>
                    <span className="font-semibold text-[#47765D] tabular-nums">
                      {correctCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#81777A] block">
                      {pendingCount > 0 ? "Səhv / Gözləmədə" : "Səhv"}
                    </span>
                    <span className="font-semibold text-[#B34D52] tabular-nums">
                      {wrongCount}
                      {pendingCount > 0 ? ` / ${pendingCount}` : ""}
                    </span>
                  </div>
                </div>

                {sub.generalFeedback && (
                  <p className="text-xs text-[#504447] bg-[#FAF8F5] p-3 rounded-lg border border-[#E8E1DB]">
                    <strong className="text-[#552C3A]">Müəllim rəyi:</strong>{" "}
                    {sub.generalFeedback}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => onSelectSubmission(sub.id)}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium transition-colors"
                >
                  Cavablara ətraflı bax
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
