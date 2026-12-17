import React, { useState } from "react";
import {
  ExamItem,
  ExamSubmission,
  MaterialItem,
  QuestionItem,
  StudentView,
  TeacherNotification,
  TeacherView,
  UserProfile,
} from "./types";
import {
  INITIAL_EXAMS,
  INITIAL_MATERIALS,
  INITIAL_SUBMISSIONS,
  INITIAL_USERS,
  SAMPLE_PHYSICS_QUESTIONS,
} from "./data/mockData";
import { AuthScreen } from "./components/AuthScreen";
import { AppShell } from "./components/AppShell";
import { TeacherDashboard } from "./components/teacher/TeacherDashboard";
import { MaterialsView } from "./components/teacher/MaterialsView";
import { AiGeneratorView } from "./components/teacher/AiGeneratorView";
import { QuestionReviewView } from "./components/teacher/QuestionReviewView";
import { TeacherExamsView } from "./components/teacher/TeacherExamsView";
import { ExamSettingsView } from "./components/teacher/ExamSettingsView";
import { OpenQuestionGradingView } from "./components/teacher/OpenQuestionGradingView";
import { ResultsAnalyticsView } from "./components/teacher/ResultsAnalyticsView";
import { StudentDashboard } from "./components/student/StudentDashboard";
import { ExamJoinView } from "./components/student/ExamJoinView";
import { StudentExamRoom } from "./components/student/StudentExamRoom";
import { StudentResultsView } from "./components/student/StudentResultsView";
import { ProfileSettingsView } from "./components/ProfileSettingsView";

export default function App() {
  const [users, setUsers] = useState<UserProfile[]>(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  const [materials, setMaterials] = useState<MaterialItem[]>(INITIAL_MATERIALS);
  const [exams, setExams] = useState<ExamItem[]>(INITIAL_EXAMS);
  const [submissions, setSubmissions] =
    useState<ExamSubmission[]>(INITIAL_SUBMISSIONS);
  const [notifications, setNotifications] = useState<TeacherNotification[]>([]);

  // Teacher workflow state
  const [teacherView, setTeacherView] = useState<TeacherView>("overview");
  const [preselectedMaterialIds, setPreselectedMaterialIds] = useState<
    string[]
  >([]);
  const [workingQuestions, setWorkingQuestions] = useState<QuestionItem[]>(
    SAMPLE_PHYSICS_QUESTIONS
  );
  const [aiWarningBanner, setAiWarningBanner] = useState<string | null>(null);
  const [activeExamId, setActiveExamId] = useState<string | null>(null);
  const [teacherSelectedSubId, setTeacherSelectedSubId] = useState<
    string | null
  >(null);
  const [teacherPreviewExam, setTeacherPreviewExam] = useState<ExamItem | null>(
    null
  );

  // Student workflow state
  const [studentView, setStudentView] = useState<StudentView>("overview");
  const [activeStudentExam, setActiveStudentExam] = useState<ExamItem | null>(
    null
  );
  const [studentSelectedSubId, setStudentSelectedSubId] = useState<
    string | null
  >(null);

  const handleLoginSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    if (user.role === "teacher") {
      setTeacherView("overview");
      setTeacherPreviewExam(null);
      setTeacherSelectedSubId(null);
    } else {
      setStudentView("overview");
      setActiveStudentExam(null);
      setStudentSelectedSubId(null);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setTeacherPreviewExam(null);
    setActiveStudentExam(null);
  };

  const handleUpdateUserProfile = (updated: UserProfile) => {
    setCurrentUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
  };

  // Teacher helpers
  const ensureWorkingExam = (status: ExamItem["status"] = "draft"): ExamItem => {
    const existing = activeExamId
      ? exams.find((e) => e.id === activeExamId)
      : undefined;

    if (existing) {
      const updated: ExamItem = {
        ...existing,
        questions: workingQuestions,
        totalPoints:
          workingQuestions.length * (existing.pointsPerQuestion || 10),
      };
      setExams((prev) =>
        prev.map((e) => (e.id === existing.id ? updated : e))
      );
      return updated;
    }

    const defaultDur =
      currentUser?.teacherDefaults?.defaultDurationMinutes || 45;
    const defaultSubj =
      currentUser?.teacherDefaults?.defaultSubject || "Fizika";

    const computedTotal = workingQuestions.reduce(
      (sum, q) => sum + (q.maxPoints || q.points || 10),
      0
    );

    const created: ExamItem = {
      id: `exam-${Date.now()}`,
      title: `Yeni ${defaultSubj} İmtahanı`,
      subject: defaultSubj,
      grade: "IX Sinif",
      teacherName: currentUser?.fullName || "Leyla Məmmədova",
      description:
        "Süni intellekt dəstəyi ilə hazırlanmış və müəllim tərəfindən təsdiqlənmiş qiymətləndirmə.",
      startDate: new Date().toISOString().slice(0, 10),
      startTime: "09:00",
      endDate: "2026-12-31",
      endTime: "23:59",
      durationMinutes: defaultDur,
      timeMode: "manual",
      pointsPerQuestion:
        workingQuestions.length > 0
          ? Math.round(computedTotal / workingQuestions.length)
          : 10,
      totalPoints: computedTotal,
      passingScore: Math.round(computedTotal * 0.5),
      code: `EDV-${Math.floor(1000 + Math.random() * 9000)}`,
      status,
      questions: workingQuestions,
      securitySettings: {
        requireFullscreen: true,
        detectTabSwitch: true,
        restrictCopy: true,
      },
      createdAt: new Date().toLocaleDateString("az-Latn-AZ", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    };

    setExams((prev) => [created, ...prev]);
    setActiveExamId(created.id);
    return created;
  };

  const upsertExam = (updated: ExamItem) => {
    setExams((prev) => {
      const exists = prev.some((e) => e.id === updated.id);
      if (exists) {
        return prev.map((e) => (e.id === updated.id ? updated : e));
      }
      return [updated, ...prev];
    });
    setActiveExamId(updated.id);
  };

  // Auth screen
  if (!currentUser) {
    return (
      <AuthScreen
        users={users}
        onLoginSuccess={handleLoginSuccess}
        onRegisterUser={(newUser) => setUsers((prev) => [...prev, newUser])}
      />
    );
  }

  // Teacher previewing student exam room
  if (currentUser.role === "teacher" && teacherPreviewExam) {
    return (
      <StudentExamRoom
        exam={teacherPreviewExam}
        student={currentUser}
        isTeacherPreview
        onSubmitExam={() => {}}
        onExitAfterSubmit={() => setTeacherPreviewExam(null)}
      />
    );
  }

  // Student taking live exam (distraction-free mode)
  if (
    currentUser.role === "student" &&
    studentView === "take-exam" &&
    activeStudentExam
  ) {
    return (
      <StudentExamRoom
        exam={activeStudentExam}
        student={currentUser}
        onSubmitExam={(sub) => {
          setSubmissions((prev) => [sub, ...prev]);
          setStudentSelectedSubId(sub.id);
        }}
        onCheatingDetected={({ submission, notification }) => {
          setSubmissions((prev) => [submission, ...prev]);
          setNotifications((prev) => [notification, ...prev]);
          setStudentSelectedSubId(submission.id);
        }}
        onExitAfterSubmit={() => {
          setActiveStudentExam(null);
          setStudentView("results");
        }}
      />
    );
  }

  // Teacher Portal
  if (currentUser.role === "teacher") {
    const teacherPageTitle: Record<TeacherView, string> = {
      overview: "İcmal",
      materials: "Materiallarım",
      "ai-generator": "Süni intellektlə sual yarat",
      "question-review": "Sualları yoxla və redaktə et",
      exams: "Testlərim",
      "exam-settings": "İmtahan parametrləri",
      "open-grading": "Açıq sualların yoxlanması",
      results: "Nəticələr",
      "student-result-detail": "Fərdi şagird nəticəsi",
      profile: "Profil və parametrlər",
    };

    const pendingOpenCount = submissions.reduce(
      (sum, sub) =>
        sum + sub.answers.filter((a) => a.needsManualGrading).length,
      0
    );

    const currentSettingsExam =
      (activeExamId && exams.find((e) => e.id === activeExamId)) ||
      exams[0];

    const handleOpenNotification = (notif: TeacherNotification) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
      );
      setTeacherSelectedSubId(notif.submissionId);
      setTeacherView("results");
    };

    const handleMarkNotificationRead = (notifId: string) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, isRead: true } : n))
      );
    };

    return (
      <AppShell
        user={currentUser}
        teacherView={teacherView}
        onNavigateTeacher={(view) => {
          if (view === "results") {
            setTeacherSelectedSubId(null);
          }
          setTeacherView(view);
        }}
        onLogout={handleLogout}
        onQuickAction={() => {
          setActiveExamId(null);
          setPreselectedMaterialIds([]);
          setTeacherView("ai-generator");
        }}
        quickActionLabel="Yeni test yarat"
        pageTitle={teacherPageTitle[teacherView]}
        pendingOpenCount={pendingOpenCount}
        notifications={notifications}
        onOpenNotification={handleOpenNotification}
        onMarkAllNotificationsRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
        }
      >
        {teacherView === "overview" && (
          <TeacherDashboard
            user={currentUser}
            exams={exams}
            submissions={submissions}
            notifications={notifications}
            onNavigate={(v) => setTeacherView(v)}
            onSelectExamForSettings={(examId) => {
              const target = exams.find((e) => e.id === examId);
              if (target) {
                setActiveExamId(target.id);
                setWorkingQuestions(target.questions);
                setTeacherView("exam-settings");
              }
            }}
            onSelectSubmission={(subId) => {
              setTeacherSelectedSubId(subId);
              setTeacherView("results");
            }}
            onOpenNotification={handleOpenNotification}
            onMarkNotificationRead={handleMarkNotificationRead}
          />
        )}

        {teacherView === "materials" && (
          <MaterialsView
            materials={materials}
            onAddMaterial={(mat) => setMaterials((prev) => [mat, ...prev])}
            onUpdateMaterial={(id, patch) =>
              setMaterials((prev) =>
                prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
              )
            }
            onDeleteMaterial={(id) =>
              setMaterials((prev) => prev.filter((m) => m.id !== id))
            }
            onStartAiWithMaterial={(matId) => {
              setActiveExamId(null);
              setPreselectedMaterialIds([matId]);
              setTeacherView("ai-generator");
            }}
          />
        )}

        {teacherView === "ai-generator" && (
          <AiGeneratorView
            materials={materials}
            preselectedMaterialIds={preselectedMaterialIds}
            defaultQuestionCount={
              currentUser.teacherDefaults?.defaultQuestionCount || 10
            }
            defaultDifficulty={
              currentUser.teacherDefaults?.defaultDifficulty || {
                easy: 30,
                medium: 40,
                hard: 30,
              }
            }
            onQuestionsGenerated={(qs, warning) => {
              setActiveExamId(null);
              setWorkingQuestions(qs);
              setAiWarningBanner(warning || null);
              setTeacherView("question-review");
            }}
            onGoToMaterials={() => setTeacherView("materials")}
          />
        )}

        {teacherView === "question-review" && (
          <QuestionReviewView
            questions={workingQuestions}
            materials={materials}
            warningBanner={aiWarningBanner}
            onChangeQuestions={(next) => {
              setWorkingQuestions(next);
              if (activeExamId) {
                setExams((prev) =>
                  prev.map((e) =>
                    e.id === activeExamId
                      ? {
                          ...e,
                          questions: next,
                          totalPoints:
                            next.length * (e.pointsPerQuestion || 10),
                        }
                      : e
                  )
                );
              }
            }}
            onSaveDraftExam={() => {
              ensureWorkingExam("draft");
            }}
            onProceedToSettings={() => {
              ensureWorkingExam("draft");
              setTeacherView("exam-settings");
            }}
          />
        )}

        {teacherView === "exams" && (
          <TeacherExamsView
            exams={exams}
            onCreateNew={() => {
              setActiveExamId(null);
              setTeacherView("ai-generator");
            }}
            onEditQuestions={(examId) => {
              const target = exams.find((e) => e.id === examId);
              if (target) {
                setActiveExamId(target.id);
                setWorkingQuestions(target.questions);
                setAiWarningBanner(null);
                setTeacherView("question-review");
              }
            }}
            onOpenSettings={(examId) => {
              const target = exams.find((e) => e.id === examId);
              if (target) {
                setActiveExamId(target.id);
                setWorkingQuestions(target.questions);
                setTeacherView("exam-settings");
              }
            }}
            onPreviewExam={(exam) => setTeacherPreviewExam(exam)}
            onDeleteExam={(examId) =>
              setExams((prev) => prev.filter((e) => e.id !== examId))
            }
          />
        )}

        {teacherView === "exam-settings" && currentSettingsExam && (
          <ExamSettingsView
            key={currentSettingsExam.id}
            exam={currentSettingsExam}
            onSaveDraft={(updated) => upsertExam(updated)}
            onPublish={(updated) => upsertExam(updated)}
            onPreview={(updated) => {
              upsertExam(updated);
              setTeacherPreviewExam(updated);
            }}
            onBackToQuestions={() => {
              setWorkingQuestions(currentSettingsExam.questions);
              setTeacherView("question-review");
            }}
          />
        )}

        {teacherView === "open-grading" && (
          <OpenQuestionGradingView
            exams={exams}
            submissions={submissions}
            onUpdateSubmission={(updated) =>
              setSubmissions((prev) =>
                prev.map((s) => (s.id === updated.id ? updated : s))
              )
            }
            onViewFullSubmission={(subId) => {
              setTeacherSelectedSubId(subId);
              setTeacherView("results");
            }}
          />
        )}

        {(teacherView === "results" ||
          teacherView === "student-result-detail") && (
          <ResultsAnalyticsView
            exams={exams}
            submissions={submissions}
            selectedSubmissionId={teacherSelectedSubId}
            onSelectSubmission={(id) => setTeacherSelectedSubId(id)}
            onUpdateSubmission={(updated) =>
              setSubmissions((prev) =>
                prev.map((s) => (s.id === updated.id ? updated : s))
              )
            }
          />
        )}

        {teacherView === "profile" && (
          <ProfileSettingsView
            user={currentUser}
            onUpdateProfile={handleUpdateUserProfile}
          />
        )}
      </AppShell>
    );
  }

  // Student Portal
  const studentPageTitle: Record<StudentView, string> = {
    overview: "İcmal",
    exams: "İmtahanlarım",
    "join-exam": "İmtahana qoşul",
    "take-exam": "İmtahan",
    results: "Nəticələrim",
    "student-result-detail": "Nəticə təfərrüatı",
    profile: "Profilim",
  };

  return (
    <AppShell
      user={currentUser}
      studentView={studentView}
      onNavigateStudent={(view) => {
        if (view === "results") {
          setStudentSelectedSubId(null);
        }
        setStudentView(view);
      }}
      onLogout={handleLogout}
      onQuickAction={() => setStudentView("join-exam")}
      quickActionLabel="İmtahana qoşul"
      pageTitle={studentPageTitle[studentView]}
    >
      {(studentView === "overview" || studentView === "exams") && (
        <StudentDashboard
          user={currentUser}
          exams={exams}
          submissions={submissions}
          showAllExamsOnly={studentView === "exams"}
          onNavigate={(v) => setStudentView(v)}
          onJoinExam={() => setStudentView("join-exam")}
          onStartExam={(exam) => {
            setStudentSelectedSubId(null);
            setActiveStudentExam(exam);
            setStudentView("take-exam");
          }}
          onViewSubmission={(subId) => {
            setStudentSelectedSubId(subId);
            setStudentView("results");
          }}
        />
      )}

      {studentView === "join-exam" && (
        <ExamJoinView
          exams={exams}
          submissions={submissions}
          student={currentUser}
          onStartExam={(exam) => {
            setStudentSelectedSubId(null);
            setActiveStudentExam(exam);
            setStudentView("take-exam");
          }}
          onCancel={() => setStudentView("overview")}
        />
      )}

      {(studentView === "results" ||
        studentView === "student-result-detail") && (
        <StudentResultsView
          user={currentUser}
          exams={exams}
          submissions={submissions}
          selectedSubmissionId={studentSelectedSubId}
          onSelectSubmission={(id) => setStudentSelectedSubId(id)}
        />
      )}

      {studentView === "profile" && (
        <ProfileSettingsView
          user={currentUser}
          onUpdateProfile={handleUpdateUserProfile}
        />
      )}
    </AppShell>
  );
}
