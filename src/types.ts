export type UserRole = "teacher" | "student";

export type DifficultyLevel = "Asan" | "Orta" | "Çətin";

export type QuestionType =
  | "multiple_choice"
  | "true_false"
  | "open"
  | "matching"
  | "calculation";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  institution: string;
  departmentOrGrade: string;
  avatarInitials: string;
  photoUrl?: string;
  teacherDefaults?: {
    defaultDurationMinutes: number;
    defaultQuestionCount: number;
    defaultSubject: string;
    defaultDifficulty: { easy: number; medium: number; hard: number };
  };
}

export interface MaterialItem {
  id: string;
  name: string;
  subject: string;
  format: "PDF" | "DOCX" | "DOC" | "TXT" | "JPG" | "PNG";
  sizeLabel: string;
  uploadedAt: string;
  status: "uploading" | "analyzing" | "ready" | "error";
  progress: number;
  pageCount: number;
  estimatedQuestions: number;
  summary: string;
  topics: string[];
  content: string;
  errorMessage?: string;
}

export interface MatchingPair {
  left: string;
  right: string;
}

export interface QuestionItem {
  id: string;
  number: number;
  type: QuestionType;
  difficulty: DifficultyLevel;
  text: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  sourceMaterialName: string;
  sourceReference: string;
  points: number;
  // Open question fields
  expectedAnswer?: string;
  gradingCriteria?: string;
  maxPoints?: number;
  // Matching fields
  matchingPairs?: MatchingPair[];
  // Calculation fields
  givenValues?: string;
  formula?: string;
  solutionSteps?: string[];
  finalAnswer?: string;
  unit?: string;
}

export type ExamStatus = "draft" | "scheduled" | "active" | "completed";

export interface ExamItem {
  id: string;
  title: string;
  subject: string;
  grade: string;
  teacherName: string;
  description: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  durationMinutes: number;
  timeMode: "manual" | "recommended";
  pointsPerQuestion: number;
  totalPoints: number;
  passingScore: number;
  code: string;
  status: ExamStatus;
  questions: QuestionItem[];
  securitySettings: {
    requireFullscreen: boolean;
    detectTabSwitch: boolean;
    restrictCopy: boolean;
  };
  createdAt: string;
}

export interface SecurityEvent {
  id: string;
  type:
    | "tab_switch"
    | "fullscreen_exit"
    | "copy_attempt"
    | "window_blur"
    | "devtools_attempt";
  message: string;
  timestamp: string;
}

export interface TeacherNotification {
  id: string;
  type: "cheating";
  studentId: string;
  studentName: string;
  studentGrade: string;
  examId: string;
  examTitle: string;
  submissionId: string;
  reason: string;
  timestamp: string;
  isRead: boolean;
}

export interface StudentQuestionAnswer {
  questionId: string;
  answer: string; // serialized for matching as JSON or formatted text
  matchingAnswers?: Record<string, string>;
  calculationWork?: string;
  isCorrect?: boolean;
  earnedPoints: number;
  maxPoints: number;
  teacherFeedback?: string;
  needsManualGrading?: boolean;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  examTitle: string;
  subject: string;
  studentId: string;
  studentName: string;
  studentGrade: string;
  submittedAt: string;
  durationUsedMinutes: number;
  totalScore: number;
  maxScore: number;
  percentage: number;
  status: "Təhvil verilib" | "Avtomatik təhvil" | "Yoxlanılır" | "Xaric edilib";
  terminationReason?: string;
  answers: StudentQuestionAnswer[];
  securityEvents: SecurityEvent[];
  generalFeedback?: string;
}

export type TeacherView =
  | "overview"
  | "materials"
  | "ai-generator"
  | "question-review"
  | "exams"
  | "exam-settings"
  | "open-grading"
  | "results"
  | "student-result-detail"
  | "profile";

export type StudentView =
  | "overview"
  | "exams"
  | "join-exam"
  | "take-exam"
  | "results"
  | "student-result-detail"
  | "profile";
