import React, { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { MaterialItem } from "../../types";

interface MaterialsViewProps {
  materials: MaterialItem[];
  onAddMaterial: (material: MaterialItem) => void;
  onUpdateMaterial: (id: string, patch: Partial<MaterialItem>) => void;
  onDeleteMaterial: (id: string) => void;
  onStartAiWithMaterial: (materialId: string) => void;
}

const SUBJECT_OPTIONS = [
  "Fizika",
  "Riyaziyyat",
  "Kimya",
  "Biologiya",
  "Azərbaycan dili",
  "Tarix",
  "İnformatika",
];

export function MaterialsView({
  materials,
  onAddMaterial,
  onUpdateMaterial,
  onDeleteMaterial,
  onStartAiWithMaterial,
}: MaterialsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("Fizika");
  const [customTitle, setCustomTitle] = useState("");
  const [manualTextMode, setManualTextMode] = useState(false);
  const [manualText, setManualText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterSubject, setFilterSubject] = useState("all");
  const [previewMaterial, setPreviewMaterial] = useState<MaterialItem | null>(
    null
  );
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const detectFormat = (fileName: string): MaterialItem["format"] => {
    const ext = fileName.split(".").pop()?.toLowerCase() || "";
    if (ext === "pdf") return "PDF";
    if (ext === "docx") return "DOCX";
    if (ext === "doc") return "DOC";
    if (ext === "jpg" || ext === "jpeg") return "JPG";
    if (ext === "png") return "PNG";
    return "TXT";
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const readFilePayload = (
    file: File
  ): Promise<{ textContent: string; base64Data?: string; mimeType?: string }> => {
    return new Promise((resolve, reject) => {
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      if (ext === "txt") {
        const reader = new FileReader();
        reader.onload = () =>
          resolve({ textContent: String(reader.result || "") });
        reader.onerror = () => reject(new Error("Fayl oxuna bilmədi."));
        reader.readAsText(file, "UTF-8");
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || "");
          const base64 = result.includes(",") ? result.split(",")[1] : result;
          resolve({
            textContent: "",
            base64Data: base64,
            mimeType:
              file.type ||
              (ext === "pdf"
                ? "application/pdf"
                : ext === "png"
                ? "image/png"
                : ext === "jpg" || ext === "jpeg"
                ? "image/jpeg"
                : "application/octet-stream"),
          });
        };
        reader.onerror = () => reject(new Error("Fayl oxuna bilmədi."));
        reader.readAsDataURL(file);
      }
    });
  };

  const processUpload = async (
    title: string,
    subject: string,
    format: MaterialItem["format"],
    sizeLabel: string,
    payload: { textContent: string; base64Data?: string; mimeType?: string }
  ) => {
    const id = `mat-${Date.now()}`;
    const today = new Date().toLocaleDateString("az-Latn-AZ", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const newItem: MaterialItem = {
      id,
      name: title,
      subject,
      format,
      sizeLabel,
      uploadedAt: today,
      status: "uploading",
      progress: 30,
      pageCount: 1,
      estimatedQuestions: 0,
      summary: "Fayl yüklənir...",
      topics: [],
      content: payload.textContent,
    };

    onAddMaterial(newItem);

    // Stage 1 -> Stage 2: Analyzing
    await new Promise((r) => setTimeout(r, 450));
    onUpdateMaterial(id, {
      status: "analyzing",
      progress: 68,
      summary: "Mətn analiz edilir...",
    });

    try {
      const canSendBinary =
        payload.mimeType === "application/pdf" ||
        payload.mimeType?.startsWith("image/");

      const response = await fetch("/api/ai/analyze-material", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subject,
          fileType: format,
          textContent: payload.textContent,
          base64Data: canSendBinary ? payload.base64Data : undefined,
          mimeType: canSendBinary ? payload.mimeType : undefined,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Analiz zamanı xəta baş verdi.");
      }

      const data = await response.json();
      onUpdateMaterial(id, {
        status: "ready",
        progress: 100,
        pageCount: data.pageOrSectionCount || 1,
        estimatedQuestions: data.estimatedQuestionCapacity || 10,
        summary: data.extractedSummary || "Material analiz edildi.",
        topics: Array.isArray(data.topics) ? data.topics : [],
        content: data.extractedText || payload.textContent,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Material analiz edilərkən xəta baş verdi.";
      onUpdateMaterial(id, {
        status: "error",
        progress: 100,
        errorMessage: msg,
      });
    }
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      const format = detectFormat(file.name);
      const title = customTitle.trim() || file.name;
      try {
        const payload = await readFilePayload(file);
        if (
          (format === "DOC" || format === "DOCX") &&
          !payload.textContent
        ) {
          payload.textContent = `Sənəd adı: ${title}. Fənn: ${selectedSubject}. (Qeyd: Word sənədi yükləndi.)`;
        }
        await processUpload(
          title,
          selectedSubject,
          format,
          formatBytes(file.size),
          payload
        );
      } catch (err) {
        console.error(err);
      }
    }
    setCustomTitle("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleManualTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    const title =
      customTitle.trim() || `${selectedSubject}_Konspekt_${materials.length + 1}.txt`;
    const byteLength = new Blob([manualText]).size;
    await processUpload(title, selectedSubject, "TXT", formatBytes(byteLength), {
      textContent: manualText.trim(),
    });
    setManualText("");
    setCustomTitle("");
    setManualTextMode(false);
  };

  const filteredMaterials = materials.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.summary.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject =
      filterSubject === "all" || m.subject === filterSubject;
    return matchesSearch && matchesSubject;
  });

  const renderStatus = (mat: MaterialItem) => {
    if (mat.status === "uploading") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B47B35]">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Fayl yüklənir</span>
        </span>
      );
    }
    if (mat.status === "analyzing") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#552C3A]">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Mətn analiz edilir</span>
        </span>
      );
    }
    if (mat.status === "error") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B34D52]">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>Xəta baş verdi</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#47765D]">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>Material hazırdır</span>
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#343033] tracking-tight">
            Materiallarım
          </h1>
          <p className="text-sm text-[#81777A] mt-1 max-w-2xl">
            Dərslik, mühazirə konspekti, Word sənədi və ya şəkilləri yükləyin. Sistem məzmunu təhlil edərək sual yaradılması üçün hazırlayır.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#FFFFFF] border border-[#E8E1DB] rounded-xl self-start">
          <button
            type="button"
            onClick={() => setManualTextMode(false)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              !manualTextMode
                ? "bg-[#552C3A] text-[#FFFFFF]"
                : "text-[#81777A] hover:text-[#343033]"
            }`}
          >
            Fayl yüklə
          </button>
          <button
            type="button"
            onClick={() => setManualTextMode(true)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              manualTextMode
                ? "bg-[#552C3A] text-[#FFFFFF]"
                : "text-[#81777A] hover:text-[#343033]"
            }`}
          >
            Mətn daxil et
          </button>
        </div>
      </div>

      {/* Drag-and-Drop / Upload Area */}
      <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 sm:p-8 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="mat-title-input"
              className="text-sm font-medium text-[#343033]"
            >
              Materialın adı (istəyə bağlı)
            </label>
            <input
              id="mat-title-input"
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Boş qalarsa faylın öz adı istifadə olunacaq"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm text-[#343033] focus:outline-none focus:border-[#552C3A]"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="mat-subject-select"
              className="text-sm font-medium text-[#343033]"
            >
              Fənn
            </label>
            <select
              id="mat-subject-select"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm text-[#343033] focus:outline-none focus:border-[#552C3A]"
            >
              {SUBJECT_OPTIONS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!manualTextMode ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            className={`rounded-xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors flex flex-col items-center justify-center gap-3 ${
              isDragging
                ? "border-[#552C3A] bg-[#F2E7E8]/60"
                : "border-[#E8E1DB] bg-[#FAF8F5] hover:border-[#B58A91]"
            }`}
          >
            <div className="w-12 h-12 rounded-xl bg-[#F2E7E8] text-[#552C3A] flex items-center justify-center">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div>
              <p className="text-base font-medium text-[#343033]">
                Faylı buraya sürükləyib buraxın və ya seçin
              </p>
              <p className="text-xs text-[#81777A] mt-1">
                Dəstəklənən formatlar: PDF · Word (DOC, DOCX) · Düz mətn (TXT) · Şəkil (JPG, PNG)
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
              multiple
              onChange={(e) => handleFiles(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium transition-colors"
            >
              <span>Fayl seç</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleManualTextSubmit} className="flex flex-col gap-3">
            <textarea
              rows={6}
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="Dərs mətni, qaydalar, düsturlar və ya mühazirə qeydlərini buraya yapışdırın..."
              className="w-full p-4 rounded-xl border border-[#E8E1DB] bg-[#FAF8F5] text-sm text-[#343033] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#552C3A]"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!manualText.trim()}
                className="px-5 py-2.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] disabled:opacity-50 text-[#FFFFFF] text-sm font-medium transition-colors"
              >
                Materialı əlavə et və analiz et
              </button>
            </div>
          </form>
        )}

        {/* 3-Stage AI Processing Legend */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E8E1DB]">
          <div className="flex items-center gap-2.5 text-xs text-[#81777A]">
            <span className="w-6 h-6 rounded-full bg-[#F2E7E8] text-[#552C3A] flex items-center justify-center font-semibold">
              1
            </span>
            <span>Fayl yüklənir</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-[#81777A]">
            <span className="w-6 h-6 rounded-full bg-[#F2E7E8] text-[#552C3A] flex items-center justify-center font-semibold">
              2
            </span>
            <span>Mətn analiz edilir</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-[#81777A]">
            <span className="w-6 h-6 rounded-full bg-[#EBF3EE] text-[#47765D] flex items-center justify-center font-semibold">
              3
            </span>
            <span>Material hazırdır</span>
          </div>
        </div>
      </section>

      {/* Filter Toolbar & Materials Table */}
      <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#81777A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Materialın adı və ya mövzu axtar..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#E8E1DB] bg-[#FAF8F5] text-sm text-[#343033] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#552C3A]"
            />
          </div>

          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            aria-label="Fənn üzrə filtr"
            className="px-3.5 py-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-sm text-[#343033] focus:outline-none focus:border-[#552C3A]"
          >
            <option value="all">Bütün fənlər</option>
            {SUBJECT_OPTIONS.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>

        {filteredMaterials.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#81777A]">
            Seçilmiş filtrə uyğun tədris materialı tapılmadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E1DB] text-xs font-medium text-[#81777A]">
                  <th className="py-3 pr-4">Materialın adı</th>
                  <th className="py-3 px-3">Fənn</th>
                  <th className="py-3 px-3">Fayl formatı</th>
                  <th className="py-3 px-3">Fayl ölçüsü</th>
                  <th className="py-3 px-3">Yüklənmə tarixi</th>
                  <th className="py-3 px-3">Vəziyyət</th>
                  <th className="py-3 pl-3 text-right">Əməliyyatlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E1DB]/70 text-sm">
                {filteredMaterials.map((mat) => (
                  <tr
                    key={mat.id}
                    className="hover:bg-[#FAF8F5] transition-colors"
                  >
                    <td className="py-4 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#F2E7E8] text-[#552C3A] flex items-center justify-center shrink-0">
                          {mat.format === "JPG" || mat.format === "PNG" ? (
                            <ImageIcon className="w-4 h-4" />
                          ) : (
                            <FileText className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#343033] truncate max-w-[260px]">
                            {mat.name}
                          </p>
                          <p className="text-xs text-[#81777A] truncate max-w-[260px]">
                            {mat.errorMessage || mat.summary}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-3 text-[#343033] whitespace-nowrap">
                      {mat.subject}
                    </td>
                    <td className="py-4 px-3 font-mono text-xs text-[#81777A] whitespace-nowrap">
                      {mat.format}
                    </td>
                    <td className="py-4 px-3 text-[#81777A] tabular-nums whitespace-nowrap">
                      {mat.sizeLabel}
                    </td>
                    <td className="py-4 px-3 text-[#81777A] tabular-nums whitespace-nowrap">
                      {mat.uploadedAt}
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap">
                      {renderStatus(mat)}
                    </td>
                    <td className="py-4 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewMaterial(mat)}
                          disabled={mat.status !== "ready"}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] hover:bg-[#F2E7E8] disabled:opacity-40 text-xs font-medium text-[#343033] transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Önizləmə</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartAiWithMaterial(mat.id)}
                          disabled={mat.status !== "ready"}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] disabled:opacity-40 text-xs font-medium text-[#FFFFFF] transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Sual yarat</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetId(mat.id)}
                          aria-label="Materialı sil"
                          className="p-1.5 rounded-lg text-[#81777A] hover:text-[#B34D52] hover:bg-[#F8EDEE] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Preview Modal */}
      {previewMaterial && (
        <div className="fixed inset-0 z-50 bg-[#343033]/50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] max-w-2xl w-full p-6 sm:p-8 shadow-2xl max-h-[85vh] flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#81777A]">
                  {previewMaterial.subject} · {previewMaterial.format} ·{" "}
                  {previewMaterial.sizeLabel} · {previewMaterial.uploadedAt}
                </p>
                <h3 className="text-xl font-semibold text-[#343033] mt-1">
                  {previewMaterial.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewMaterial(null)}
                className="p-1.5 rounded-lg text-[#81777A] hover:text-[#343033] hover:bg-[#F4EFE8]"
                aria-label="Bağla"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#F4EFE8] text-sm text-[#343033] leading-relaxed">
              <p className="font-medium text-[#552C3A] mb-1">
                Akademik xülasə
              </p>
              <p>{previewMaterial.summary}</p>
              {previewMaterial.topics.length > 0 && (
                <p className="text-xs text-[#81777A] mt-2">
                  Mövzular: {previewMaterial.topics.join(" · ")}
                </p>
              )}
            </div>

            <div className="flex-1 overflow-y-auto border border-[#E8E1DB] rounded-xl p-4 bg-[#FAF8F5] text-sm text-[#343033] whitespace-pre-wrap leading-relaxed">
              {previewMaterial.content || "Mətn məzmunu mövcud deyil."}
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPreviewMaterial(null)}
                className="px-4 py-2 rounded-lg border border-[#E8E1DB] text-sm font-medium text-[#343033] hover:bg-[#F4EFE8]"
              >
                Bağla
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = previewMaterial.id;
                  setPreviewMaterial(null);
                  onStartAiWithMaterial(id);
                }}
                className="px-4 py-2 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-sm font-medium text-[#FFFFFF]"
              >
                Bu materialdan sual yarat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetId && (
        <div className="fixed inset-0 z-50 bg-[#343033]/50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] max-w-md w-full p-6 shadow-2xl flex flex-col gap-4">
            <h3 className="text-lg font-semibold text-[#343033]">
              Materialı silmək istəyirsiniz?
            </h3>
            <p className="text-sm text-[#81777A]">
              Bu material silindikdən sonra ondan yeni sual yaratmaq mümkün olmayacaq.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="px-4 py-2 rounded-lg border border-[#E8E1DB] text-sm font-medium text-[#343033] hover:bg-[#F4EFE8]"
              >
                Ləğv et
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteMaterial(deleteTargetId);
                  setDeleteTargetId(null);
                }}
                className="px-4 py-2 rounded-lg bg-[#B34D52] hover:bg-[#993E43] text-sm font-medium text-[#FFFFFF]"
              >
                Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
