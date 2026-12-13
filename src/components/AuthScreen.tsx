import React, { useState } from "react";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { UserProfile, UserRole } from "../types";
import { BrandMark } from "./BrandMark";

type AuthMode = "login" | "register" | "forgot";

interface AuthScreenProps {
  users: UserProfile[];
  onLoginSuccess: (user: UserProfile) => void;
  onRegisterUser: (user: UserProfile) => void;
}

export function AuthScreen({
  users,
  onLoginSuccess,
  onRegisterUser,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("leyla.mammadova@eduvia.az");
  const [password, setPassword] = useState("eduvia2026");
  const [role, setRole] = useState<UserRole>("teacher");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError("Zəhmət olmasa e-poçt ünvanı və şifrəni daxil edin.");
      return;
    }
    const found = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (found) {
      onLoginSuccess(found);
      return;
    }
    setError("Bu e-poçt ünvanı ilə qeydiyyat tapılmadı. Yeni hesab yaradın və ya hazır hesablardan istifadə edin.");
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !email.trim() || !password.trim()) {
      setError("Bütün məcburi sahələri doldurun.");
      return;
    }
    if (password.trim().length < 6) {
      setError("Şifrə ən azı 6 simvoldan ibarət olmalıdır.");
      return;
    }
    const exists = users.some(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (exists) {
      setError("Bu e-poçt ünvanı artıq sistemdə mövcuddur.");
      return;
    }

    const parts = fullName.trim().split(/\s+/);
    const initials = parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");

    const newUser: UserProfile = {
      id: `${role}-${Date.now()}`,
      fullName: fullName.trim(),
      email: email.trim(),
      role,
      institution: "Bakı Akademik Liseyi",
      departmentOrGrade: role === "teacher" ? "Ümumi fənn kafedrası" : "IX Sinif",
      avatarInitials: initials || "ED",
      teacherDefaults:
        role === "teacher"
          ? {
              defaultDurationMinutes: 45,
              defaultQuestionCount: 15,
              defaultSubject: "Fizika",
              defaultDifficulty: { easy: 30, medium: 40, hard: 30 },
            }
          : undefined,
    };

    onRegisterUser(newUser);
    onLoginSuccess(newUser);
  };

  const handleForgot = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError("Şifrə bərpası üçün e-poçt ünvanınızı daxil edin.");
      return;
    }
    setSuccessMessage(
      `Şifrə yeniləmə təlimatı ${email.trim()} ünvanına göndərildi.`
    );
  };

  const quickLogin = (targetRole: UserRole) => {
    const user = users.find((u) => u.role === targetRole);
    if (user) {
      onLoginSuccess(user);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4EFE8] flex flex-col lg:flex-row overflow-x-hidden">
      {/* Left Brand & Academic Artwork Column */}
      <div className="w-full lg:w-[46%] xl:w-[48%] bg-[#552C3A] text-[#FFFFFF] px-5 py-5 sm:px-8 sm:py-7 lg:p-10 xl:p-12 flex flex-col justify-between relative overflow-hidden shrink-0">
        <div className="relative z-10 flex items-center justify-between gap-4">
          <BrandMark light subtitle="Akademik Qiymətləndirmə Platforması" />
        </div>

        {/* Compact mobile/tablet subtitle */}
        <p className="relative z-10 mt-3 text-xs sm:text-sm text-[#F2E7E8]/85 leading-relaxed lg:hidden max-w-xl">
          Müəllimlər üçün mənbəyə əsaslanan sual tərtibi, şagirdlər üçün fokuslanmış imtahan mühiti.
        </p>

        {/* Full academic artwork & value proposition on desktop split-screen */}
        <div className="relative z-10 hidden lg:flex my-6 xl:my-10 flex-col gap-5 xl:gap-6 max-w-lg">
          <div className="rounded-2xl overflow-hidden border border-[#FFFFFF]/15 bg-[#43222D] aspect-[4/3] max-h-[260px] xl:max-h-[320px] w-full max-w-sm xl:max-w-md shadow-[0_16px_40px_-8px_rgba(30,15,22,0.45)]">
            {!imgError ? (
              <img
                src="/src/assets/images/auth_academic_art_1795810596888.jpg"
                alt="Eduvia akademik tədris mühiti"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-8 bg-[#43222D] text-[#F2E7E8]">
                <svg
                  className="w-24 h-24 opacity-80"
                  viewBox="0 0 120 120"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <rect x="24" y="20" width="72" height="80" rx="6" />
                  <path d="M40 42h40M40 58h40M40 74h26" />
                </svg>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2.5 xl:gap-3">
            <h1 className="text-2xl xl:text-3xl font-semibold tracking-tight text-balance leading-snug text-[#FFFFFF]">
              Elmi dəqiqliklə qurulan süni intellekt dəstəkli imtahan mühiti
            </h1>
            <p className="text-sm xl:text-base text-[#F2E7E8]/85 leading-relaxed">
              Müəllimlər dərslik və tədris materiallarından saniyələr ərzində mənbəyə əsaslanan suallar hazırlayır, şagirdlər isə diqqət yayındırmayan mühitdə biliklərini sınayırlar.
            </p>
          </div>
        </div>

        <div className="relative z-10 hidden lg:flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#F2E7E8]/75">
          <span>Mənbəyə əsaslanan sual tərtibi</span>
          <span aria-hidden="true">·</span>
          <span>5 sual formatı</span>
          <span aria-hidden="true">·</span>
          <span>Şəffaf analitika</span>
        </div>
      </div>

      {/* Right Authentication Form Column */}
      <div className="flex-1 flex items-center justify-center px-4 py-6 sm:p-8 lg:p-10 xl:p-16 min-w-0">
        <div className="w-full max-w-md bg-[#FFFFFF] rounded-2xl border border-[#E8E1DB] p-5 sm:p-8 shadow-[0_2px_8px_-2px_rgba(85,44,58,0.04),0_4px_16px_-4px_rgba(52,48,51,0.03)]">
          {/* Mode Switcher */}
          {mode !== "forgot" ? (
            <div className="flex items-center gap-1 p-1 bg-[#F4EFE8] rounded-xl mb-5 sm:mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                  setSuccessMessage(null);
                }}
                className={`flex-1 py-2 px-2.5 sm:px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === "login"
                    ? "bg-[#FFFFFF] text-[#552C3A] shadow-sm"
                    : "text-[#81777A] hover:text-[#343033]"
                }`}
              >
                Daxil ol
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                  setSuccessMessage(null);
                }}
                className={`flex-1 py-2 px-2.5 sm:px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === "register"
                    ? "bg-[#FFFFFF] text-[#552C3A] shadow-sm"
                    : "text-[#81777A] hover:text-[#343033]"
                }`}
              >
                Qeydiyyatdan keç
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
                setSuccessMessage(null);
              }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#552C3A] hover:text-[#43222D] mb-5 sm:mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Girişə qayıt</span>
            </button>
          )}

          {/* Heading */}
          <div className="mb-5 sm:mb-6">
            <h2 className="text-xl sm:text-2xl font-semibold text-[#343033] tracking-tight">
              {mode === "login" && "Hesabınıza daxil olun"}
              {mode === "register" && "Yeni hesab yaradın"}
              {mode === "forgot" && "Şifrəni bərpa edin"}
            </h2>
            <p className="text-sm text-[#81777A] mt-1">
              {mode === "login" &&
                "Müəllim və ya şagird portalına keçid üçün məlumatlarınızı daxil edin."}
              {mode === "register" &&
                "Rolunuzu seçin və Eduvia akademik platformasına qoşulun."}
              {mode === "forgot" &&
                "Qeydiyyatdan keçmiş e-poçt ünvanınızı daxil edin."}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#F8EDEE] border border-[#B34D52]/30 text-sm text-[#B34D52]">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#EBF3EE] border border-[#47765D]/30 text-sm text-[#47765D] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {mode === "login" && (
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-email"
                  className="text-sm font-medium text-[#343033]"
                >
                  E-poçt ünvanı
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#81777A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ad.soyad@eduvia.az"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-[#343033] text-sm focus:outline-none focus:border-[#552C3A] focus:ring-2 focus:ring-[#B58A91]/25"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="login-password"
                    className="text-sm font-medium text-[#343033]"
                  >
                    Şifrə
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setError(null);
                      setSuccessMessage(null);
                    }}
                    className="text-xs font-medium text-[#552C3A] hover:underline"
                  >
                    Şifrəni unutmusunuz?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#81777A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-[#343033] text-sm focus:outline-none focus:border-[#552C3A] focus:ring-2 focus:ring-[#B58A91]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Şifrəni gizlət" : "Şifrəni göstər"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#81777A] hover:text-[#343033]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="mt-2 w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium transition-colors"
              >
                Daxil ol
              </button>

              <div className="pt-5 mt-2 border-t border-[#E8E1DB] flex flex-col gap-2.5">
                <p className="text-xs text-[#81777A] text-center">
                  Hazır nümunə hesabları ilə sürətli keçid:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => quickLogin("teacher")}
                    className="min-h-[40px] py-2 px-3 rounded-lg border border-[#E8E1DB] bg-[#FAF8F5] hover:bg-[#F2E7E8] hover:border-[#B58A91] text-xs font-medium text-[#343033] transition-colors text-center"
                  >
                    Müəllim kimi daxil ol
                  </button>
                  <button
                    type="button"
                    onClick={() => quickLogin("student")}
                    className="min-h-[40px] py-2 px-3 rounded-lg border border-[#E8E1DB] bg-[#FAF8F5] hover:bg-[#F2E7E8] hover:border-[#B58A91] text-xs font-medium text-[#343033] transition-colors text-center"
                  >
                    Şagird kimi daxil ol
                  </button>
                </div>
              </div>
            </form>
          )}

          {mode === "register" && (
            <form onSubmit={handleRegister} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-name"
                  className="text-sm font-medium text-[#343033]"
                >
                  Ad və soyad
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#81777A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Məsələn: Elvin Əliyev"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-[#343033] text-sm focus:outline-none focus:border-[#552C3A] focus:ring-2 focus:ring-[#B58A91]/25"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-email"
                  className="text-sm font-medium text-[#343033]"
                >
                  E-poçt
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#81777A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ad.soyad@eduvia.az"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-[#343033] text-sm focus:outline-none focus:border-[#552C3A] focus:ring-2 focus:ring-[#B58A91]/25"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-password"
                  className="text-sm font-medium text-[#343033]"
                >
                  Şifrə
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#81777A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ən azı 6 simvol"
                    className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-[#343033] text-sm focus:outline-none focus:border-[#552C3A] focus:ring-2 focus:ring-[#B58A91]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Şifrəni gizlət" : "Şifrəni göstər"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#81777A] hover:text-[#343033]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-[#343033]">
                  İstifadəçi rolu
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole("teacher")}
                    className={`py-2.5 px-3 rounded-lg border text-sm font-medium transition-colors ${
                      role === "teacher"
                        ? "border-[#552C3A] bg-[#F2E7E8] text-[#552C3A]"
                        : "border-[#E8E1DB] bg-[#FFFFFF] text-[#343033] hover:bg-[#FAF8F5]"
                    }`}
                  >
                    Müəllim
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("student")}
                    className={`py-2.5 px-3 rounded-lg border text-sm font-medium transition-colors ${
                      role === "student"
                        ? "border-[#552C3A] bg-[#F2E7E8] text-[#552C3A]"
                        : "border-[#E8E1DB] bg-[#FFFFFF] text-[#343033] hover:bg-[#FAF8F5]"
                    }`}
                  >
                    Şagird
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="mt-2 w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium transition-colors"
              >
                Qeydiyyatdan keç
              </button>
            </form>
          )}

          {mode === "forgot" && (
            <form onSubmit={handleForgot} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="forgot-email"
                  className="text-sm font-medium text-[#343033]"
                >
                  E-poçt ünvanı
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#81777A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="forgot-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ad.soyad@eduvia.az"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-[#343033] text-sm focus:outline-none focus:border-[#552C3A] focus:ring-2 focus:ring-[#B58A91]/25"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium transition-colors"
              >
                Bərpa linki göndər
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
