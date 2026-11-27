import React, { useRef, useState } from "react";
import { Camera, CheckCircle2, Lock, Save } from "lucide-react";
import { UserProfile } from "../types";

interface ProfileSettingsViewProps {
  user: UserProfile;
  onUpdateProfile: (updated: UserProfile) => void;
}

export function ProfileSettingsView({
  user,
  onUpdateProfile,
}: ProfileSettingsViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [departmentOrGrade, setDepartmentOrGrade] = useState(
    user.departmentOrGrade
  );
  const [photoUrl, setPhotoUrl] = useState(user.photoUrl || "");

  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [defaultDuration, setDefaultDuration] = useState(
    user.teacherDefaults?.defaultDurationMinutes ?? 45
  );
  const [defaultCount, setDefaultCount] = useState(
    user.teacherDefaults?.defaultQuestionCount ?? 15
  );
  const [defaultSubject, setDefaultSubject] = useState(
    user.teacherDefaults?.defaultSubject ?? "Fizika"
  );
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoUrl(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = fullName.trim().split(/\s+/);
    const initials = parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");

    onUpdateProfile({
      ...user,
      fullName: fullName.trim() || user.fullName,
      email: email.trim() || user.email,
      departmentOrGrade: departmentOrGrade.trim() || user.departmentOrGrade,
      avatarInitials: initials || user.avatarInitials,
      photoUrl: photoUrl || undefined,
      teacherDefaults:
        user.role === "teacher"
          ? {
              defaultDurationMinutes: defaultDuration,
              defaultQuestionCount: defaultCount,
              defaultSubject,
              defaultDifficulty: user.teacherDefaults?.defaultDifficulty || {
                easy: 30,
                medium: 40,
                hard: 30,
              },
            }
          : undefined,
    });
    setCurrentPass("");
    setNewPass("");
    setSavedMsg("Profil və hesab parametrləri uğurla yeniləndi.");
    setTimeout(() => setSavedMsg(null), 3500);
  };

  return (
    <div className="max-w-3xl flex flex-col gap-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#343033] tracking-tight">
          {user.role === "teacher" ? "Profil və parametrlər" : "Profilim"}
        </h1>
        <p className="text-sm text-[#81777A] mt-1">
          Şəxsi məlumatlarınızı, şifrənizi və hesab parametrlərinizi idarə edin.
        </p>
      </div>

      {savedMsg && (
        <div className="p-4 rounded-xl bg-[#EBF3EE] border border-[#47765D]/30 text-sm text-[#47765D] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        {/* Profile Identity Card */}
        <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-5">
          <div className="flex items-center gap-4">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={fullName}
                className="w-16 h-16 rounded-full object-cover border border-[#E8E1DB]"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#552C3A] text-[#FFFFFF] flex items-center justify-center text-lg font-semibold">
                {user.avatarInitials}
              </div>
            )}
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E8E1DB] hover:bg-[#FAF8F5] text-xs font-medium text-[#343033]"
              >
                <Camera className="w-3.5 h-3.5 text-[#552C3A]" />
                <span>Profil şəkli dəyiş</span>
              </button>
              <p className="text-xs text-[#81777A] mt-1">
                {user.role === "teacher" ? "Müəllim" : "Şagird"} ·{" "}
                {user.institution}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#343033]">
                Ad və soyad
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] text-sm"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#343033]">
                E-poçt
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] text-sm"
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-sm font-medium text-[#343033]">
                {user.role === "teacher" ? "Kafedra / Bölmə" : "Sinif"}
              </label>
              <input
                type="text"
                value={departmentOrGrade}
                onChange={(e) => setDepartmentOrGrade(e.target.value)}
                className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] text-sm"
              />
            </div>
          </div>
        </section>

        {/* Password Change */}
        <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-4">
          <h2 className="text-base font-semibold text-[#343033] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#552C3A]" />
            <span>Şifrəni dəyiş</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#343033]">
                Cari şifrə
              </label>
              <input
                type="password"
                value={currentPass}
                onChange={(e) => setCurrentPass(e.target.value)}
                placeholder="••••••••"
                className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] text-sm"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#343033]">
                Yeni şifrə
              </label>
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Ən azı 6 simvol"
                className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] text-sm"
              />
            </div>
          </div>
        </section>

        {/* Teacher-Specific Account Settings */}
        {user.role === "teacher" && (
          <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-6 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04)] flex flex-col gap-4">
            <h2 className="text-base font-semibold text-[#343033]">
              Hesab parametrləri (Müəllim üçün standart dəyərlər)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Standart imtahan müddəti (dəq)
                </label>
                <input
                  type="number"
                  min={5}
                  value={defaultDuration}
                  onChange={(e) =>
                    setDefaultDuration(
                      Math.max(5, parseInt(e.target.value || "45", 10))
                    )
                  }
                  className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] text-sm tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Standart sual sayı
                </label>
                <input
                  type="number"
                  min={1}
                  value={defaultCount}
                  onChange={(e) =>
                    setDefaultCount(
                      Math.max(1, parseInt(e.target.value || "15", 10))
                    )
                  }
                  className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] text-sm tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#343033]">
                  Standart fənn
                </label>
                <input
                  type="text"
                  value={defaultSubject}
                  onChange={(e) => setDefaultSubject(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg border border-[#E8E1DB] text-sm"
                />
              </div>
            </div>
          </section>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Dəyişiklikləri yadda saxla</span>
          </button>
        </div>
      </form>
    </div>
  );
}
