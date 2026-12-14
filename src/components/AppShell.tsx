import React, { useState } from "react";
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { StudentView, TeacherView, UserProfile } from "../types";
import { BrandMark } from "./BrandMark";

interface AppShellProps {
  user: UserProfile;
  teacherView?: TeacherView;
  studentView?: StudentView;
  onNavigateTeacher?: (view: TeacherView) => void;
  onNavigateStudent?: (view: StudentView) => void;
  onLogout: () => void;
  onQuickAction: () => void;
  quickActionLabel: string;
  pageTitle: string;
  pendingOpenCount?: number;
  children: React.ReactNode;
}

export function AppShell({
  user,
  teacherView,
  studentView,
  onNavigateTeacher,
  onNavigateStudent,
  onLogout,
  onQuickAction,
  quickActionLabel,
  pageTitle,
  pendingOpenCount = 0,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const teacherNav: Array<{
    id: TeacherView;
    label: string;
    icon: React.ReactNode;
    matchViews?: TeacherView[];
    count?: number;
  }> = [
    {
      id: "overview",
      label: "İcmal",
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: "materials",
      label: "Materiallarım",
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
    },
    {
      id: "ai-generator",
      label: "Süni intellektlə sual yarat",
      icon: <Sparkles className="w-4 h-4 shrink-0" />,
      matchViews: ["ai-generator", "question-review"],
    },
    {
      id: "exams",
      label: "Testlərim",
      icon: <FileText className="w-4 h-4 shrink-0" />,
      matchViews: ["exams", "exam-settings"],
    },
    {
      id: "open-grading",
      label: "Açıq sualların yoxlanması",
      icon: <ClipboardCheck className="w-4 h-4 shrink-0" />,
      count: pendingOpenCount,
    },
    {
      id: "results",
      label: "Nəticələr",
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
      matchViews: ["results", "student-result-detail"],
    },
    {
      id: "profile",
      label: "Profil və parametrlər",
      icon: <Settings className="w-4 h-4 shrink-0" />,
    },
  ];

  const studentNav: Array<{
    id: StudentView;
    label: string;
    icon: React.ReactNode;
    matchViews?: StudentView[];
  }> = [
    {
      id: "overview",
      label: "İcmal",
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: "exams",
      label: "İmtahanlarım",
      icon: <ClipboardCheck className="w-4 h-4 shrink-0" />,
      matchViews: ["exams", "join-exam"],
    },
    {
      id: "results",
      label: "Nəticələrim",
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
      matchViews: ["results", "student-result-detail"],
    },
    {
      id: "profile",
      label: "Profilim",
      icon: <User className="w-4 h-4 shrink-0" />,
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between bg-[#552C3A] text-[#FFFFFF] p-5">
      <div className="flex flex-col gap-7">
        <div className="flex items-center justify-between">
          <BrandMark
            light
            subtitle={user.role === "teacher" ? "Müəllim Portalı" : "Şagird Portalı"}
          />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#F2E7E8] hover:bg-[#FFFFFF]/10"
            aria-label="Menyunu bağla"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex flex-col gap-1.5" aria-label="Əsas naviqasiya">
          {user.role === "teacher" &&
            teacherNav.map((item) => {
              const isActive = item.matchViews
                ? teacherView && item.matchViews.includes(teacherView)
                : teacherView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigateTeacher?.(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                    isActive
                      ? "bg-[#FFFFFF] text-[#552C3A]"
                      : "text-[#F2E7E8]/85 hover:bg-[#FFFFFF]/10 hover:text-[#FFFFFF]"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && item.count > 0 && (
                    <span
                      className={`text-xs font-semibold tabular-nums px-1.5 py-0.5 rounded-md shrink-0 ${
                        isActive
                          ? "bg-[#552C3A] text-[#FFFFFF]"
                          : "bg-[#B47B35] text-[#FFFFFF]"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}

          {user.role === "student" &&
            studentNav.map((item) => {
              const isActive = item.matchViews
                ? studentView && item.matchViews.includes(studentView)
                : studentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigateStudent?.(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                    isActive
                      ? "bg-[#FFFFFF] text-[#552C3A]"
                      : "text-[#F2E7E8]/85 hover:bg-[#FFFFFF]/10 hover:text-[#FFFFFF]"
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
        </nav>
      </div>

      {/* User Account Footer */}
      <div className="pt-4 border-t border-[#FFFFFF]/15 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          {user.photoUrl ? (
            <img
              src={user.photoUrl}
              alt={user.fullName}
              className="w-10 h-10 rounded-full object-cover border border-[#FFFFFF]/25 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#B58A91]/30 border border-[#FFFFFF]/20 flex items-center justify-center text-sm font-semibold shrink-0">
              {user.avatarInitials}
            </div>
          )}
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium text-[#FFFFFF] truncate">
              {user.fullName}
            </span>
            <span className="text-xs text-[#F2E7E8]/75 truncate">
              {user.departmentOrGrade}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#FFFFFF]/10 hover:bg-[#FFFFFF]/18 text-xs font-medium text-[#FFFFFF] transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Hesabdan çıx</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4EFE8] text-[#343033] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 fixed inset-y-0 left-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#343033]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] h-full z-10 shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        {/* Clean Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-[#F4EFE8]/95 backdrop-blur-sm border-b border-[#E8E1DB] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E8E1DB] bg-[#FFFFFF] text-[#343033]"
              aria-label="Menyunu aç"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#81777A] hidden sm:inline whitespace-nowrap">
                {user.institution}
              </span>
              <span className="text-[#81777A] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#343033] truncate">
                {pageTitle}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onQuickAction}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#552C3A] hover:bg-[#43222D] text-[#FFFFFF] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {user.role === "teacher" ? (
              <Plus className="w-4 h-4" />
            ) : (
              <KeyRound className="w-4 h-4" />
            )}
            <span>{quickActionLabel}</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1240px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
