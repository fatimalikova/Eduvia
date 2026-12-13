import {
  ExamItem,
  ExamSubmission,
  MaterialItem,
  QuestionItem,
  UserProfile,
} from "../types";

export const INITIAL_USERS: UserProfile[] = [
  {
    id: "teacher-1",
    fullName: "Leyla Məmmədova",
    email: "leyla.mammadova@eduvia.az",
    role: "teacher",
    institution: "Bakı Akademik Liseyi",
    departmentOrGrade: "Fizika kafedrası",
    avatarInitials: "LM",
    teacherDefaults: {
      defaultDurationMinutes: 45,
      defaultQuestionCount: 15,
      defaultSubject: "Fizika",
      defaultDifficulty: { easy: 30, medium: 40, hard: 30 },
    },
  },
  {
    id: "student-1",
    fullName: "Aysel Quliyeva",
    email: "aysel.quliyeva@eduvia.az",
    role: "student",
    institution: "Bakı Akademik Liseyi",
    departmentOrGrade: "IX Sinif (9A)",
    avatarInitials: "AQ",
  },
];

export const INITIAL_MATERIALS: MaterialItem[] = [
  {
    id: "mat-1",
    name: "Fizika_IX_Mexanika_ve_Nyuton_Qanunlari.pdf",
    subject: "Fizika",
    format: "PDF",
    sizeLabel: "3.8 MB",
    uploadedAt: "18 Noyabr 2026",
    status: "ready",
    progress: 100,
    pageCount: 14,
    estimatedQuestions: 32,
    summary:
      "Kinematika və dinamikanın əsasları: bərabərtəcilli hərəkət, Nyutonun I, II və III qanunları, Ümumdünya cazibə qanunu, sürtünmə və elastiklik qüvvələri.",
    topics: [
      "Bərabərtəcilli düzxətli hərəkət",
      "Nyutonun I, II və III qanunları",
      "Ağırlıq və sürtünmə qüvvəsi",
      "Cismin impulsu və saxlanma qanunu",
    ],
    content: `Səhifə 1-3: Bərabərtəcilli düzxətli hərəkət.
Cismə təsir edən qüvvələrin əvəzləyicisi sabit olduqda cisim bərabərtəcilli hərəkət edir. Təcil sürət dəyişməsinin zaman fərqinə nisbətidir: a = (v - v₀) / t. Təcilin BS-də vahidi m/san²-dır.
Gedilən yol düsturu: S = v₀t + at² / 2. Başlanğıc sürət sıfır olduqda (v₀ = 0) yol S = at² / 2 olur.

Səhifə 4-7: Nyutonun qanunları.
Nyutonun I qanunu (Ətalət qanunu): Cismə başqa cisimlər təsir etmədikdə və ya təsirlər bir-birini tarazlaşdırdıqda cisim sükunət halını və ya düzxətli bərabərsürətli hərəkət halını saxlayır.
Nyutonun II qanunu: Cismin aldığı təcil ona təsir edən əvəzləyici qüvvə ilə düz, cismin kütləsi ilə tərs mütənasibdir: a = F / m və ya F = ma. Qüvvənin vahidi 1 Nyutondur (1 N = 1 kq · m/san²).
Nyutonun III qanunu: İki cisim bir-biri ilə modulca bərabər, istiqamətcə əks olan qüvvələrlə qarşılıqlı təsirdə olur: F₁ = -F₂. Bu qüvvələr müxtəlif cisimlərə tətbiq olunduğundan bir-birini tarazlaşdırmır.

Səhifə 8-11: Ağırlıq, Elastiklik və Sürtünmə qüvvələri.
Ağırlıq qüvvəsi Yer tərəfindən cismin cəzb olunduğu qüvvədir: F_ağ = mg (burada g ≈ 10 m/san² və ya dəqiq 9.8 m/san²).
Huk qanunu: Elastik deformasiya zamanı yaranan elastiklik qüvvəsi mütləq uzanma ilə düz mütənasibdir: F_el = k · Δx, burada k sərtlik əmsalıdır (vahidi N/m).
Sürüşmə sürtünmə qüvvəsi: F_sür = μ · N, burada μ sürtünmə əmsalı (ölçüsüz kəmiyyət), N isə dayaq reaksiya qüvvəsidir. Üfüqi səthdə N = mg.

Səhifə 12-14: İmpuls və Mexaniki İş.
Cismin impulsu kütlə ilə sürətin hasilinə bərabər vektorial kəmiyyətdir: p = m · v (vahidi kq · m/san).
Mexaniki iş: A = F · S · cos(α). Vahidi Couldur (C). Güc görülən işin zamana nisbətidir: N = A / t (vahidi Vatt, Vt). Kinetik enerji E_k = mv² / 2, potensial enerji E_p = mgh.`,
  },
  {
    id: "mat-2",
    name: "Elektrodinamika_Sabit_Cereyan_Qanunlari.docx",
    subject: "Fizika",
    format: "DOCX",
    sizeLabel: "1.9 MB",
    uploadedAt: "15 Noyabr 2026",
    status: "ready",
    progress: 100,
    pageCount: 9,
    estimatedQuestions: 22,
    summary:
      "Elektrik yükü, Kulon qanunu, Om qanunu, naqillərin ardıcıl və paralel birləşdirilməsi, elektrik cərəyanının işi və gücü.",
    topics: [
      "Kulon qanunu və elektrik sahəsi",
      "Dövrə hissəsi üçün Om qanunu",
      "Naqillərin ardıcıl və paralel birləşməsi",
      "Coul-Lens qanunu",
    ],
    content: `Bölmə 1: Elektrostatika və Kulon qanunu.
İki nöqtəvi yük arasındakı qarşılıqlı təsir qüvvəsi yüklərin modulları hasili ilə düz, aralarındakı məsafənin kvadratı ilə tərs mütənasibdir: F = k · |q₁|·|q₂| / r², burada k = 9 · 10⁹ N·m²/Kl².

Bölmə 2: Sabit cərəyan və Om qanunu.
Cərəyan şiddəti naqilin en kəsiyindən vahid zamanda keçən yük miqdarıdır: I = q / t (vahidi Amper, A).
Dövrə hissəsi üçün Om qanunu: Cərəyan şiddəti gərginliklə düz, müqavimətlə tərs mütənasibdir: I = U / R.
Naqilin müqaviməti R = ρ · l / S.
Ardıcıl birləşmədə cərəyan şiddəti eynidir (I = I₁ = I₂), ümumi müqavimət toplanır (R = R₁ + R₂).
Paralel birləşmədə gərginlik eynidir (U = U₁ = U₂), ümumi müqavimət 1/R = 1/R₁ + 1/R₂.

Bölmə 3: Cərəyanın işi və Coul-Lens qanunu.
Cərəyanın işi: A = U · I · t = I²Rt. Gücü: P = U · I. Coul-Lens qanunu: Q = I²Rt.`,
  },
  {
    id: "mat-3",
    name: "Riyaziyyat_Kvadrat_Tenlikler_ve_Funksiyalar.txt",
    subject: "Riyaziyyat",
    format: "TXT",
    sizeLabel: "420 KB",
    uploadedAt: "10 Noyabr 2026",
    status: "ready",
    progress: 100,
    pageCount: 6,
    estimatedQuestions: 18,
    summary:
      "Kvadrat tənliklərin diskriminant üsulu ilə həlli, Viyet teoremi və kvadratik funksiyanın qrafik xassələri.",
    topics: [
      "Diskriminant və köklərin sayı",
      "Viyet teoremi",
      "Parabola təpə nöqtəsi",
    ],
    content: `Fəsil 1: ax² + bx + c = 0 (a ≠ 0) kvadrat tənliyi.
Diskriminant D = b² - 4ac. D > 0 olduqda iki müxtəlif həqiqi kök var, D = 0 olduqda bir (iki bərabər) kök var, D < 0 olduqda həqiqi kök yoxdur.
Viyet teoremi: x² + px + q = 0 çevrilmiş kvadrat tənliyində köklərin cəmi x₁ + x₂ = -p, hasili x₁ · x₂ = q.`,
  },
];

export const SAMPLE_PHYSICS_QUESTIONS: QuestionItem[] = [
  {
    id: "q-1",
    number: 1,
    type: "multiple_choice",
    difficulty: "Asan",
    text: "BS-də (Beynəlxalq Vahidlər Sistemində) qüvvənin ölçü vahidi hansıdır və əsas vahidlərlə necə ifadə olunur?",
    options: [
      "1 Nyuton (1 kq · m/san²)",
      "1 Coul (1 kq · m²/san²)",
      "1 Vatt (1 kq · m²/san³)",
      "1 Paskal (1 kq / (m · san²))",
    ],
    correctAnswer: "1 Nyuton (1 kq · m/san²)",
    explanation:
      "Nyutonun II qanununa (F = ma) əsasən qüvvənin vahidi 1 N = 1 kq · m/san²-dır.",
    sourceMaterialName: "Fizika_IX_Mexanika_ve_Nyuton_Qanunlari.pdf",
    sourceReference: "Səhifə 4-7 (Nyutonun II qanunu)",
    points: 10,
  },
  {
    id: "q-2",
    number: 2,
    type: "true_false",
    difficulty: "Asan",
    text: "Nyutonun III qanununa görə qarşılıqlı təsir qüvvələri modulca bərabər və istiqamətcə əks olduğu üçün bir-birini tarazlaşdırır.",
    options: ["Doğru", "Yanlış"],
    correctAnswer: "Yanlış",
    explanation:
      "Əks-təsir qüvvələri modulca bərabər və istiqamətcə əks olsalar da, müxtəlif cisimlərə tətbiq olunduqları üçün bir-birini tarazlaşdırmırlar.",
    sourceMaterialName: "Fizika_IX_Mexanika_ve_Nyuton_Qanunlari.pdf",
    sourceReference: "Səhifə 4-7 (Nyutonun III qanunu)",
    points: 10,
  },
  {
    id: "q-3",
    number: 3,
    type: "calculation",
    difficulty: "Orta",
    text: "Kütləsi m = 4 kq olan cisim üfüqi səth üzərində F = 20 N dartı qüvvəsinin təsiri altında hərəkət edir. Cisimlə səth arasındakı sürüşmə sürtünmə əmsalı μ = 0.2 olarsa (g = 10 m/san²), cismin aldığı təcili hesablayın.",
    options: [],
    correctAnswer: "3 m/san²",
    explanation:
      "Əvvəlcə sürtünmə qüvvəsi tapılır: F_sür = μmg = 0.2 · 4 · 10 = 8 N. Əvəzləyici qüvvə F_əv = 20 - 8 = 12 N. Təcil a = F_əv / m = 12 / 4 = 3 m/san².",
    sourceMaterialName: "Fizika_IX_Mexanika_ve_Nyuton_Qanunlari.pdf",
    sourceReference: "Səhifə 8-11 (Sürtünmə qüvvəsi və Nyutonun II qanunu)",
    points: 15,
    givenValues: "m = 4 kq, F = 20 N, μ = 0.2, g = 10 m/san²",
    formula: "a = (F - μmg) / m",
    solutionSteps: [
      "Dayağın reaksiya qüvvəsi: N = mg = 4 · 10 = 40 N",
      "Sürtünmə qüvvəsi: F_sür = μ · N = 0.2 · 40 = 8 N",
      "Əvəzləyici qüvvə: F_əv = F - F_sür = 20 - 8 = 12 N",
      "Təcil: a = F_əv / m = 12 / 4 = 3 m/san²",
    ],
    finalAnswer: "3",
    unit: "m/san²",
  },
  {
    id: "q-4",
    number: 4,
    type: "matching",
    difficulty: "Orta",
    text: "Fiziki kəmiyyətləri onların hesablanma düsturları və ya vahidləri ilə uyğunlaşdırın.",
    options: [],
    correctAnswer:
      "Mexaniki iş (A) → F · S · cos(α); Kinetik enerji (E_k) → m · v² / 2; Elastiklik qüvvəsi (F_el) → k · Δx; Cismin impulsu (p) → m · v",
    explanation:
      "Mexaniki iş A = F·S·cos(α), kinetik enerji E_k = mv²/2, Huk qanunu isə F_el = k·Δx ilə hesablanır.",
    sourceMaterialName: "Fizika_IX_Mexanika_ve_Nyuton_Qanunlari.pdf",
    sourceReference: "Səhifə 8-14",
    points: 15,
    matchingPairs: [
      { left: "Mexaniki iş (A)", right: "F · S · cos(α)" },
      { left: "Kinetik enerji (E_k)", right: "m · v² / 2" },
      { left: "Elastiklik qüvvəsi (F_el)", right: "k · Δx" },
      { left: "Cismin impulsu (p)", right: "m · v" },
    ],
  },
  {
    id: "q-5",
    number: 5,
    type: "open",
    difficulty: "Çətin",
    text: "Nyutonun I qanununu (Ətalət qanununu) ifadə edin və gündəlik həyatdan bir fiziki nümunə ilə izahını yazın.",
    options: [],
    correctAnswer:
      "Cismə başqa cisimlər təsir etmədikdə və ya təsirlər bir-birini tarazlaşdırdıqda cisim sükunət halını və ya düzxətli bərabərsürətli hərəkətini saxlayır. Məsələn, avtomobil qəfil əyləc verdikdə sərnişinlərin ətalət hesabına irəli meyl etməsi.",
    explanation:
      "Ətalət cismin öz sürətini saxlamaq xassəsidir və yalnız kütlədən asılıdır.",
    sourceMaterialName: "Fizika_IX_Mexanika_ve_Nyuton_Qanunlari.pdf",
    sourceReference: "Səhifə 4-7 (Nyutonun I qanunu)",
    points: 20,
    expectedAnswer:
      "Cismə xarici qüvvə təsir etmədikdə və ya əvəzləyici qüvvə sıfır olduqda cisim sükunətdə qalır və ya düzxətli bərabərsürətli hərəkət edir.",
    gradingCriteria:
      "Qanunun dəqiq tərifi (10 bal), əvəzləyici qüvvənin sıfır olması şərtinin qeydi (5 bal), real nümunənin düzgün izahı (5 bal).",
    maxPoints: 20,
  },
];

export const INITIAL_EXAMS: ExamItem[] = [
  {
    id: "exam-1",
    title: "IX Sinif Fizika — Mexanika və Dinamika BSQ-1",
    subject: "Fizika",
    grade: "IX Sinif",
    teacherName: "Leyla Məmmədova",
    description:
      "Bərabərtəcilli hərəkət, Nyuton qanunları, sürtünmə qüvvəsi və mexaniki iş mövzularını əhatə edən böyük summativ qiymətləndirmə.",
    startDate: "2026-11-27",
    startTime: "09:00",
    endDate: "2026-12-31",
    endTime: "23:59",
    durationMinutes: 45,
    timeMode: "manual",
    pointsPerQuestion: 14,
    totalPoints: 70,
    passingScore: 40,
    code: "EDV-9042",
    status: "active",
    questions: SAMPLE_PHYSICS_QUESTIONS,
    securitySettings: {
      requireFullscreen: true,
      detectTabSwitch: true,
      restrictCopy: true,
    },
    createdAt: "20 Noyabr 2026",
  },
  {
    id: "exam-2",
    title: "X Sinif Fizika — Sabit Cərəyan Qanunları KSQ-2",
    subject: "Fizika",
    grade: "X Sinif",
    teacherName: "Leyla Məmmədova",
    description:
      "Om qanunu, naqillərin birləşdirilməsi və Coul-Lens qanunu üzrə kiçik summativ qiymətləndirmə.",
    startDate: "2026-12-05",
    startTime: "10:00",
    endDate: "2026-12-05",
    endTime: "12:00",
    durationMinutes: 35,
    timeMode: "recommended",
    pointsPerQuestion: 10,
    totalPoints: 50,
    passingScore: 30,
    code: "EDV-4418",
    status: "scheduled",
    questions: [
      {
        id: "q-e2-1",
        number: 1,
        type: "multiple_choice",
        difficulty: "Asan",
        text: "Dövrə hissəsi üçün Om qanunu hansı düsturla ifadə olunur?",
        options: ["I = U / R", "I = U · R", "I = R / U", "I = U² / R"],
        correctAnswer: "I = U / R",
        explanation: "Cərəyan şiddəti gərginliklə düz, müqavimətlə tərs mütənasibdir.",
        sourceMaterialName: "Elektrodinamika_Sabit_Cereyan_Qanunlari.docx",
        sourceReference: "Bölmə 2",
        points: 10,
      },
      {
        id: "q-e2-2",
        number: 2,
        type: "calculation",
        difficulty: "Orta",
        text: "Müqaviməti R = 12 Om olan naqilin uclarındakı gərginlik U = 36 V olarsa, naqildən keçən cərəyan şiddətini hesablayın.",
        options: [],
        correctAnswer: "3 A",
        explanation: "Om qanununa əsasən I = U / R = 36 / 12 = 3 A.",
        sourceMaterialName: "Elektrodinamika_Sabit_Cereyan_Qanunlari.docx",
        sourceReference: "Bölmə 2",
        points: 10,
        givenValues: "R = 12 Om, U = 36 V",
        formula: "I = U / R",
        solutionSteps: ["I = 36 V / 12 Om = 3 A"],
        finalAnswer: "3",
        unit: "A",
      },
    ],
    securitySettings: {
      requireFullscreen: true,
      detectTabSwitch: true,
      restrictCopy: true,
    },
    createdAt: "24 Noyabr 2026",
  },
  {
    id: "exam-3",
    title: "IX Sinif Fizika — Kinematika Təməlləri (Keçmiş)",
    subject: "Fizika",
    grade: "IX Sinif",
    teacherName: "Leyla Məmmədova",
    description: "Düzxətli bərabərsürətli və bərabərtəcilli hərəkət üzrə diaqnostik qiymətləndirmə.",
    startDate: "2026-10-12",
    startTime: "10:00",
    endDate: "2026-10-12",
    endTime: "11:00",
    durationMinutes: 40,
    timeMode: "manual",
    pointsPerQuestion: 10,
    totalPoints: 70,
    passingScore: 40,
    code: "EDV-1190",
    status: "completed",
    questions: SAMPLE_PHYSICS_QUESTIONS,
    securitySettings: {
      requireFullscreen: true,
      detectTabSwitch: true,
      restrictCopy: true,
    },
    createdAt: "10 Oktyabr 2026",
  },
];

export const INITIAL_SUBMISSIONS: ExamSubmission[] = [
  {
    id: "sub-1",
    examId: "exam-3",
    examTitle: "IX Sinif Fizika — Kinematika Təməlləri (Keçmiş)",
    subject: "Fizika",
    studentId: "student-1",
    studentName: "Aysel Quliyeva",
    studentGrade: "9A",
    submittedAt: "12 Oktyabr 2026, 10:34",
    durationUsedMinutes: 34,
    totalScore: 66,
    maxScore: 70,
    percentage: 94,
    status: "Təhvil verilib",
    generalFeedback:
      "Çox yaxşı nəticədir, Aysel. Hesablama addımlarını səliqəli və ölçü vahidləri ilə yazmısan.",
    securityEvents: [],
    answers: [
      {
        questionId: "q-1",
        answer: "1 Nyuton (1 kq · m/san²)",
        isCorrect: true,
        earnedPoints: 10,
        maxPoints: 10,
      },
      {
        questionId: "q-2",
        answer: "Yanlış",
        isCorrect: true,
        earnedPoints: 10,
        maxPoints: 10,
      },
      {
        questionId: "q-3",
        answer: "3 m/san²",
        isCorrect: true,
        earnedPoints: 15,
        maxPoints: 15,
      },
      {
        questionId: "q-4",
        answer: "Mexaniki iş → F · S · cos(α); Kinetik enerji → m · v² / 2; Elastiklik qüvvəsi → k · Δx; Cismin impulsu (p) → m · v",
        isCorrect: true,
        earnedPoints: 15,
        maxPoints: 15,
      },
      {
        questionId: "q-5",
        answer:
          "Cismə xarici qüvvələr təsir etmədikdə və ya onların əvəzləyicisi sıfır olduqda cisim sükunətini və ya düzxətli bərabərsürətli hərəkətini saxlayır. Avtobus qəfil dayandıqda sərnişinlər irəli əyilir.",
        isCorrect: true,
        earnedPoints: 16,
        maxPoints: 20,
        teacherFeedback: "Tərif və nümunə düzgündür. Kütlənin ətalət ölçüsü olduğunu da qeyd etmək olardı.",
        needsManualGrading: false,
      },
    ],
  },
  {
    id: "sub-2",
    examId: "exam-1",
    examTitle: "IX Sinif Fizika — Mexanika və Dinamika BSQ-1",
    subject: "Fizika",
    studentId: "student-2",
    studentName: "Əli Məmmədov",
    studentGrade: "9A",
    submittedAt: "27 Noyabr 2026, 09:41",
    durationUsedMinutes: 41,
    totalScore: 62,
    maxScore: 70,
    percentage: 89,
    status: "Təhvil verilib",
    generalFeedback: "Sabit və inamlı performans.",
    securityEvents: [],
    answers: [
      {
        questionId: "q-1",
        answer: "1 Nyuton (1 kq · m/san²)",
        isCorrect: true,
        earnedPoints: 10,
        maxPoints: 10,
      },
      {
        questionId: "q-2",
        answer: "Yanlış",
        isCorrect: true,
        earnedPoints: 10,
        maxPoints: 10,
      },
      {
        questionId: "q-3",
        answer: "3 m/san²",
        isCorrect: true,
        earnedPoints: 15,
        maxPoints: 15,
      },
      {
        questionId: "q-4",
        answer: "Mexaniki iş → F · S · cos(α); Kinetik enerji → m · v² / 2",
        isCorrect: false,
        earnedPoints: 10,
        maxPoints: 15,
      },
      {
        questionId: "q-5",
        answer: "Ətalət qanunu cismin sürətini saxlamasıdır.",
        isCorrect: true,
        earnedPoints: 17,
        maxPoints: 20,
        needsManualGrading: true,
      },
    ],
  },
  {
    id: "sub-3",
    examId: "exam-1",
    examTitle: "IX Sinif Fizika — Mexanika və Dinamika BSQ-1",
    subject: "Fizika",
    studentId: "student-3",
    studentName: "Fidan Həsənli",
    studentGrade: "9B",
    submittedAt: "27 Noyabr 2026, 09:44",
    durationUsedMinutes: 44,
    totalScore: 53,
    maxScore: 70,
    percentage: 76,
    status: "Təhvil verilib",
    securityEvents: [
      {
        id: "sec-1",
        type: "tab_switch",
        message: "İmtahan səhifəsindən çıxış (vərəq dəyişmə) qeydə alındı.",
        timestamp: "09:22:18",
      },
    ],
    answers: [
      {
        questionId: "q-1",
        answer: "1 Nyuton (1 kq · m/san²)",
        isCorrect: true,
        earnedPoints: 10,
        maxPoints: 10,
      },
      {
        questionId: "q-2",
        answer: "Doğru",
        isCorrect: false,
        earnedPoints: 0,
        maxPoints: 10,
      },
      {
        questionId: "q-3",
        answer: "3 m/san²",
        isCorrect: true,
        earnedPoints: 15,
        maxPoints: 15,
      },
      {
        questionId: "q-4",
        answer: "Mexaniki iş → F · S · cos(α); Kinetik enerji → m · v² / 2; Elastiklik qüvvəsi → k · Δx; Cismin impulsu (p) → m · v",
        isCorrect: true,
        earnedPoints: 15,
        maxPoints: 15,
      },
      {
        questionId: "q-5",
        answer: "Cismə qüvvə təsir etmədikdə hərəkətini saxlayır.",
        isCorrect: true,
        earnedPoints: 13,
        maxPoints: 20,
        needsManualGrading: true,
      },
    ],
  },
  {
    id: "sub-4",
    examId: "exam-1",
    examTitle: "IX Sinif Fizika — Mexanika və Dinamika BSQ-1",
    subject: "Fizika",
    studentId: "student-4",
    studentName: "Kənan Məmmədov",
    studentGrade: "9B",
    submittedAt: "27 Noyabr 2026, 09:45",
    durationUsedMinutes: 45,
    totalScore: 31,
    maxScore: 70,
    percentage: 44,
    status: "Avtomatik təhvil",
    generalFeedback: "Nyutonun III qanunu və sürtünmə qüvvəsi bölmələrini təkrarlamaq lazımdır.",
    securityEvents: [
      {
        id: "sec-2",
        type: "fullscreen_exit",
        message: "Tam ekran rejimindən çıxış qeydə alındı.",
        timestamp: "09:18:04",
      },
      {
        id: "sec-3",
        type: "tab_switch",
        message: "İmtahan səhifəsindən çıxış qeydə alındı.",
        timestamp: "09:31:49",
      },
    ],
    answers: [
      {
        questionId: "q-1",
        answer: "1 Nyuton (1 kq · m/san²)",
        isCorrect: true,
        earnedPoints: 10,
        maxPoints: 10,
      },
      {
        questionId: "q-2",
        answer: "Doğru",
        isCorrect: false,
        earnedPoints: 0,
        maxPoints: 10,
      },
      {
        questionId: "q-3",
        answer: "5 m/san²",
        isCorrect: false,
        earnedPoints: 0,
        maxPoints: 15,
      },
      {
        questionId: "q-4",
        answer: "Mexaniki iş → F · S · cos(α)",
        isCorrect: false,
        earnedPoints: 8,
        maxPoints: 15,
      },
      {
        questionId: "q-5",
        answer: "Cisim sükunətdə qalır.",
        isCorrect: true,
        earnedPoints: 13,
        maxPoints: 20,
      },
    ],
  },
];
