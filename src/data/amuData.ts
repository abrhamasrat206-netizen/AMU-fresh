export type CampusName =
  | 'Main Campus'
  | 'Abaya Campus'
  | 'Chamo Campus'
  | 'Kulfo Campus'
  | 'Kuflo Campus'
  | 'Nech Sar Campus'
  | 'Sawla Campus';

export interface Department {
  id: string;
  name: string;
  shortName: string;
  faculty: string;
  campus: CampusName;
  building: string;
  headName: string;
  headOfficeHours: string;
  studentCount: number;
}

export interface CourseScheduleItem {
  id: string;
  departmentId: string;
  courseCode: string;
  courseTitle: string;
  instructor: string;
  officeHours: string;
  officeLocation: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  startTime: string;
  endTime: string;
  room: string;
  campus: CampusName;
  type: 'Lecture' | 'Lab' | 'Tutorial';
  credits: number;
}

export interface GradeRecord {
  id: string;
  departmentId: string;
  courseCode: string;
  courseTitle: string;
  credits: number;
  continuousAssessment: number;
  finalExam: number;
  totalScore: number;
  letterGrade: 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+';
  gradePoints: number;
  semester: string;
}

export interface CampusNewsItem {
  id: string;
  departmentId: string | 'all';
  title: string;
  summary: string;
  campus: CampusName;
  category: 'Academic' | 'Research' | 'Events' | 'Registrar';
  publishedAt: string;
  author: string;
  imageUrl?: string;
}

export interface AssignmentTask {
  id: string;
  departmentId: string;
  courseCode: string;
  courseTitle: string;
  title: string;
  instructions: string;
  dueDate: string;
  maxPoints: number;
  allowedTypes: string;
}

export interface CoreCourseCatalogItem {
  code: string;
  label: string;
  fullTitle: string;
  departmentId: string;
}

export interface StarterFolder {
  id: string;
  name: string;
  category: 'Lecture Notes' | 'Past Exams' | 'Lab Manuals' | 'Course Materials' | 'Custom';
  departmentId: string;
  courseCode: string;
}

export interface StarterMaterial {
  id: string;
  folderId: string;
  title: string;
  courseCode: string;
  departmentId: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  notes: string;
  starred: boolean;
  cachedOffline: boolean;
}

export const AMU_HERO_IMAGE = '/src/assets/images/amu_campus_hero_1796578796932.jpg';
export const AMU_LAB_IMAGE = '/src/assets/images/amu_engineering_lab_1796578797518.jpg';
export const AMU_LIBRARY_IMAGE = '/src/assets/images/amu_library_study_1796578796176.jpg';
export const AMU_STUDENT_AVATAR = '/src/assets/images/amu_student_avatar_1796578796207.jpg';

export const CORE_STUDY_COURSES: CoreCourseCatalogItem[] = [
  { code: 'Math1011', label: 'Maths', fullTitle: 'General & Applied Mathematics', departmentId: 'natural-sciences' },
  { code: 'Phys1011', label: 'Physics', fullTitle: 'General Physics & Mechanics', departmentId: 'natural-sciences' },
  { code: 'Phil1011', label: 'Logic', fullTitle: 'Logic & Critical Thinking', departmentId: 'business-econ' },
  { code: 'Engl1011', label: 'English', fullTitle: 'Communicative English Skills', departmentId: 'business-econ' },
  { code: 'Psyc1011', label: 'Psychology', fullTitle: 'General Psychology', departmentId: 'medicine-hs' },
  { code: 'Geog1011', label: 'Geography', fullTitle: 'Geography of Ethiopia & the Horn', departmentId: 'agricultural-sci' },
];

export const AMU_DEPARTMENTS: Department[] = [
  {
    id: 'freshman',
    name: 'Freshman',
    shortName: 'Freshman',
    faculty: 'School of Freshman & Common Studies',
    campus: 'Main Campus',
    building: 'Freshman Academic Complex, Block A',
    headName: 'Dr. Dawit Bekele',
    headOfficeHours: 'Tue & Thu · 14:00–16:00 (Block A-102)',
    studentCount: 2450,
  },
  {
    id: 'hydraulic-civil',
    name: 'Hydraulic & Water Resources Engineering',
    shortName: 'Hydraulics & Civil',
    faculty: 'Arba Minch Water Technology Institute',
    campus: 'Main Campus',
    building: 'Water Tech Hall, Block H',
    headName: 'Dr. Tadesse Alemu',
    headOfficeHours: 'Mon & Wed · 14:30–16:30 (Block H-215)',
    studentCount: 1850,
  },
  {
    id: 'electrical-ce',
    name: 'Electrical & Computer Engineering',
    shortName: 'Electrical & CE',
    faculty: 'Institute of Technology',
    campus: 'Main Campus',
    building: 'Engineering Wing B',
    headName: 'Eng. Selamawit Girma',
    headOfficeHours: 'Tue & Fri · 10:30–12:30 (Wing B-218)',
    studentCount: 1180,
  },
  {
    id: 'mechanical-ie',
    name: 'Mechanical & Industrial Engineering',
    shortName: 'Mechanical Eng',
    faculty: 'Institute of Technology',
    campus: 'Main Campus',
    building: 'Workshop Complex W-1',
    headName: 'Dr. Mekonnen Tesfaye',
    headOfficeHours: 'Mon & Thu · 13:30–15:30 (W-108)',
    studentCount: 960,
  },
  {
    id: 'medicine-hs',
    name: 'Medicine & Health Sciences',
    shortName: 'Medicine & Health',
    faculty: 'College of Medicine & Health Sciences',
    campus: 'Nech Sar Campus',
    building: 'Clinical Sciences Pavilion',
    headName: 'Dr. Genet Kassahun',
    headOfficeHours: 'Wed & Fri · 13:30–15:30 (Pavilion N-04)',
    studentCount: 1640,
  },
  {
    id: 'natural-sciences',
    name: 'Natural & Computational Sciences',
    shortName: 'Natural Sciences',
    faculty: 'College of Natural Sciences',
    campus: 'Abaya Campus',
    building: 'Science Hall A-2',
    headName: 'Dr. Solomon Abera',
    headOfficeHours: 'Tue & Thu · 10:00–12:00 (Science A-208)',
    studentCount: 1310,
  },
  {
    id: 'business-econ',
    name: 'Business & Economics',
    shortName: 'Business & Econ',
    faculty: 'College of Business & Economics',
    campus: 'Chamo Campus',
    building: 'Chamo Academic Center',
    headName: 'Dr. Tigist Haile',
    headOfficeHours: 'Mon & Wed · 10:00–12:00 (Chamo CH-110)',
    studentCount: 1520,
  },
  {
    id: 'agricultural-sci',
    name: 'Agricultural & Rift Valley Sciences',
    shortName: 'Agricultural Sci',
    faculty: 'College of Agricultural Sciences',
    campus: 'Kulfo Campus',
    building: 'Kulfo Agronomy Hall',
    headName: 'Dr. Bereket Mamo',
    headOfficeHours: 'Tue & Thu · 14:00–16:00 (Kulfo K-106)',
    studentCount: 1090,
  },
];

export const AMU_SCHEDULES: CourseScheduleItem[] = [
  {
    id: 'sch-1',
    departmentId: 'freshman',
    courseCode: 'Math1011',
    courseTitle: 'General & Applied Mathematics',
    instructor: 'Dr. Dawit Bekele',
    officeHours: 'Tue & Thu · 14:00–16:00',
    officeLocation: 'Block A-102',
    day: 'Mon',
    startTime: '08:30',
    endTime: '10:30',
    room: 'Main Hall B-104',
    campus: 'Main Campus',
    type: 'Lecture',
    credits: 3,
  },
  {
    id: 'sch-2',
    departmentId: 'freshman',
    courseCode: 'Phys1011',
    courseTitle: 'General Physics & Mechanics',
    instructor: 'Dr. Solomon Abera',
    officeHours: 'Wed · 13:30–16:00',
    officeLocation: 'Science Hall A-208',
    day: 'Mon',
    startTime: '14:00',
    endTime: '16:00',
    room: 'Physics Lab A-108',
    campus: 'Abaya Campus',
    type: 'Lab',
    credits: 3,
  },
  {
    id: 'sch-3',
    departmentId: 'freshman',
    courseCode: 'Geog1011',
    courseTitle: 'Geography of Ethiopia & the Horn',
    instructor: 'Dr. Martha Gebre',
    officeHours: 'Mon & Thu · 11:00–12:30',
    officeLocation: 'Block A-210',
    day: 'Tue',
    startTime: '10:30',
    endTime: '12:30',
    room: 'Main Hall B-204',
    campus: 'Main Campus',
    type: 'Lecture',
    credits: 3,
  },
  {
    id: 'sch-4',
    departmentId: 'freshman',
    courseCode: 'Psyc1011',
    courseTitle: 'General Psychology',
    instructor: 'Dr. Genet Kassahun',
    officeHours: 'Tue & Fri · 14:00–15:30',
    officeLocation: 'Block A-112',
    day: 'Wed',
    startTime: '08:30',
    endTime: '10:30',
    room: 'Main Hall B-104',
    campus: 'Main Campus',
    type: 'Lecture',
    credits: 3,
  },
  {
    id: 'sch-5',
    departmentId: 'freshman',
    courseCode: 'Phil1011',
    courseTitle: 'Logic & Critical Thinking',
    instructor: 'Dr. Alemayehu Tadesse',
    officeHours: 'Wed · 10:00–12:00',
    officeLocation: 'Abaya Hall A-110',
    day: 'Thu',
    startTime: '13:30',
    endTime: '15:30',
    room: 'Abaya Hall A-106',
    campus: 'Abaya Campus',
    type: 'Tutorial',
    credits: 3,
  },
  {
    id: 'sch-6',
    departmentId: 'freshman',
    courseCode: 'Engl1011',
    courseTitle: 'Communicative English Skills',
    instructor: 'Ms. Bethlehem Getachew',
    officeHours: 'Mon & Fri · 11:30–13:00',
    officeLocation: 'Main Hall B-209',
    day: 'Fri',
    startTime: '09:00',
    endTime: '11:00',
    room: 'Main Hall B-202',
    campus: 'Main Campus',
    type: 'Lecture',
    credits: 3,
  },
  {
    id: 'sch-7',
    departmentId: 'hydraulic-civil',
    courseCode: 'HWRE3022',
    courseTitle: 'Open Channel Hydraulics',
    instructor: 'Dr. Tadesse Alemu',
    officeHours: 'Mon & Wed · 14:30–16:30',
    officeLocation: 'Water Tech H-215',
    day: 'Mon',
    startTime: '08:30',
    endTime: '10:30',
    room: 'Water Tech H-201',
    campus: 'Main Campus',
    type: 'Lecture',
    credits: 4,
  },
  {
    id: 'sch-8',
    departmentId: 'hydraulic-civil',
    courseCode: 'Geog1011',
    courseTitle: 'Geography & Rift Valley Hydrology',
    instructor: 'Dr. Martha Gebre',
    officeHours: 'Thu · 10:00–12:30',
    officeLocation: 'Water Tech H-114',
    day: 'Wed',
    startTime: '10:30',
    endTime: '12:30',
    room: 'Hydraulics Lab H-102',
    campus: 'Main Campus',
    type: 'Lab',
    credits: 3,
  },
  {
    id: 'sch-9',
    departmentId: 'electrical-ce',
    courseCode: 'ECEg3112',
    courseTitle: 'Embedded Microcontrollers',
    instructor: 'Eng. Selamawit Girma',
    officeHours: 'Tue & Fri · 10:30–12:30',
    officeLocation: 'Eng Wing B-218',
    day: 'Tue',
    startTime: '08:30',
    endTime: '10:30',
    room: 'Eng Wing B-210',
    campus: 'Main Campus',
    type: 'Lecture',
    credits: 3,
  },
  {
    id: 'sch-10',
    departmentId: 'mechanical-ie',
    courseCode: 'MEng3051',
    courseTitle: 'Thermodynamics & Renewable Turbines',
    instructor: 'Dr. Mekonnen Tesfaye',
    officeHours: 'Mon & Thu · 13:30–15:30',
    officeLocation: 'Workshop W-108',
    day: 'Thu',
    startTime: '09:00',
    endTime: '11:00',
    room: 'Workshop W-104',
    campus: 'Main Campus',
    type: 'Lecture',
    credits: 3,
  },
  {
    id: 'sch-11',
    departmentId: 'medicine-hs',
    courseCode: 'Psyc1011',
    courseTitle: 'General & Clinical Psychology',
    instructor: 'Dr. Genet Kassahun',
    officeHours: 'Wed & Fri · 13:30–15:30',
    officeLocation: 'Pavilion N-04',
    day: 'Mon',
    startTime: '08:00',
    endTime: '10:00',
    room: 'Nech Sar Hall N-12',
    campus: 'Nech Sar Campus',
    type: 'Lecture',
    credits: 3,
  },
  {
    id: 'sch-12',
    departmentId: 'natural-sciences',
    courseCode: 'Phys1011',
    courseTitle: 'General Physics & Mechanics',
    instructor: 'Dr. Solomon Abera',
    officeHours: 'Tue & Thu · 10:00–12:00',
    officeLocation: 'Science Hall A-208',
    day: 'Wed',
    startTime: '14:00',
    endTime: '16:00',
    room: 'Abaya Science A-204',
    campus: 'Abaya Campus',
    type: 'Lecture',
    credits: 3,
  },
  {
    id: 'sch-13',
    departmentId: 'business-econ',
    courseCode: 'Econ3021',
    courseTitle: 'Macroeconomic Policy & Development',
    instructor: 'Dr. Tigist Haile',
    officeHours: 'Mon & Wed · 10:00–12:00',
    officeLocation: 'Chamo Center CH-110',
    day: 'Tue',
    startTime: '13:30',
    endTime: '15:30',
    room: 'Chamo Center CH-105',
    campus: 'Chamo Campus',
    type: 'Lecture',
    credits: 3,
  },
  {
    id: 'sch-14',
    departmentId: 'agricultural-sci',
    courseCode: 'Agri2011',
    courseTitle: 'Sustainable Irrigation Agronomy',
    instructor: 'Dr. Bereket Mamo',
    officeHours: 'Tue & Thu · 14:00–16:00',
    officeLocation: 'Kulfo Hall K-106',
    day: 'Fri',
    startTime: '08:30',
    endTime: '10:30',
    room: 'Kulfo Hall K-101',
    campus: 'Kulfo Campus',
    type: 'Lab',
    credits: 3,
  },
];

export const AMU_GRADES: GradeRecord[] = [
  {
    id: 'grd-1',
    departmentId: 'freshman',
    courseCode: 'Phys1011',
    courseTitle: 'General Physics & Mechanics',
    credits: 3,
    continuousAssessment: 45,
    finalExam: 46,
    totalScore: 91,
    letterGrade: 'A+',
    gradePoints: 4.0,
    semester: 'Semester I · 2026',
  },
  {
    id: 'grd-2',
    departmentId: 'freshman',
    courseCode: 'Math1011',
    courseTitle: 'General & Applied Mathematics',
    credits: 3,
    continuousAssessment: 43,
    finalExam: 44,
    totalScore: 87,
    letterGrade: 'A',
    gradePoints: 4.0,
    semester: 'Semester I · 2026',
  },
  {
    id: 'grd-3',
    departmentId: 'freshman',
    courseCode: 'Geog1011',
    courseTitle: 'Geography of Ethiopia & the Horn',
    credits: 3,
    continuousAssessment: 40,
    finalExam: 42,
    totalScore: 82,
    letterGrade: 'A-',
    gradePoints: 3.75,
    semester: 'Semester I · 2026',
  },
  {
    id: 'grd-4',
    departmentId: 'freshman',
    courseCode: 'Phil1011',
    courseTitle: 'Logic & Critical Thinking',
    credits: 3,
    continuousAssessment: 41,
    finalExam: 43,
    totalScore: 84,
    letterGrade: 'A-',
    gradePoints: 3.75,
    semester: 'Semester I · 2026',
  },
  {
    id: 'grd-5',
    departmentId: 'freshman',
    courseCode: 'Engl1011',
    courseTitle: 'Communicative English Skills',
    credits: 3,
    continuousAssessment: 42,
    finalExam: 44,
    totalScore: 86,
    letterGrade: 'A',
    gradePoints: 4.0,
    semester: 'Semester I · 2026',
  },
  {
    id: 'grd-6',
    departmentId: 'natural-sciences',
    courseCode: 'Phys1011',
    courseTitle: 'General Physics & Mechanics',
    credits: 3,
    continuousAssessment: 40,
    finalExam: 39,
    totalScore: 79,
    letterGrade: 'B+',
    gradePoints: 3.5,
    semester: 'Semester I · 2026',
  },
  {
    id: 'grd-7',
    departmentId: 'medicine-hs',
    courseCode: 'Psyc1011',
    courseTitle: 'General Psychology',
    credits: 3,
    continuousAssessment: 44,
    finalExam: 44,
    totalScore: 88,
    letterGrade: 'A',
    gradePoints: 4.0,
    semester: 'Semester I · 2026',
  },
  {
    id: 'grd-8',
    departmentId: 'agricultural-sci',
    courseCode: 'Geog1011',
    courseTitle: 'Geography of Ethiopia & the Horn',
    credits: 3,
    continuousAssessment: 42,
    finalExam: 41,
    totalScore: 83,
    letterGrade: 'A-',
    gradePoints: 3.75,
    semester: 'Semester I · 2026',
  },
];

export const AMU_NEWS: CampusNewsItem[] = [
  {
    id: 'news-1',
    departmentId: 'all',
    title: '2026/27 Final Exam Timetable & Main Library Extended Hours',
    summary:
      'Arba Minch University Main Campus and Chamo Campus libraries will remain open until 23:00 daily through the examination window, with offline syllabus packs mirrored on the student portal.',
    campus: 'Main Campus',
    category: 'Registrar',
    publishedAt: '2026-12-06 · 08:15',
    author: 'Office of the University Registrar',
    imageUrl: AMU_LIBRARY_IMAGE,
  },
  {
    id: 'news-2',
    departmentId: 'hydraulic-civil',
    title: 'Abaya-Chamo Rift Valley Hydrology Observatory Opens New Sensor Lab',
    summary:
      'Water Technology Institute researchers and senior students commissioned twelve automated watershed telemetry nodes along the Kulfo River basin for real-time catchment modeling.',
    campus: 'Main Campus',
    category: 'Research',
    publishedAt: '2026-12-05 · 14:40',
    author: 'AMU Water Technology Institute',
    imageUrl: AMU_LAB_IMAGE,
  },
  {
    id: 'news-3',
    departmentId: 'freshman',
    title: 'Freshman & Core Course Past Exam Bundles Now Available Offline',
    summary:
      'Updated exam banks and lecture notes for Maths, Physics, Logic, English, Psychology, and Geography have been organized in student course folders.',
    campus: 'Abaya Campus',
    category: 'Academic',
    publishedAt: '2026-12-04 · 11:20',
    author: 'Academic Resource Center',
  },
  {
    id: 'news-4',
    departmentId: 'medicine-hs',
    title: 'Nech Sar Clinical Simulation Rotations Schedule Published',
    summary:
      'Third- and fourth-year clinical groups should confirm shift assignments and upload vaccination certificates through the Assignments & Documents tab.',
    campus: 'Nech Sar Campus',
    category: 'Academic',
    publishedAt: '2026-12-03 · 09:00',
    author: 'College of Medicine & Health Sciences',
  },
];

export const AMU_ASSIGNMENTS: AssignmentTask[] = [
  {
    id: 'asgn_phys1011_lab4',
    departmentId: 'freshman',
    courseCode: 'Phys1011',
    courseTitle: 'General Physics & Mechanics',
    title: 'Lab 4: Projectile Motion & Conservation Worksheet',
    instructions: 'Upload your lab measurement write-up (PDF/DOCX) or clear mobile scan of your data table.',
    dueDate: 'Dec 11, 2026 · 23:59',
    maxPoints: 20,
    allowedTypes: '.pdf,.docx,.zip,image/*',
  },
  {
    id: 'asgn_math1011_ps3',
    departmentId: 'natural-sciences',
    courseCode: 'Math1011',
    courseTitle: 'General & Applied Mathematics',
    title: 'Problem Set 3: Eigenvalues & Differential Equations',
    instructions: 'Capture handwritten solutions from mobile camera or attach a PDF document.',
    dueDate: 'Dec 12, 2026 · 17:00',
    maxPoints: 15,
    allowedTypes: '.pdf,.docx,image/*',
  },
  {
    id: 'asgn_phil1011_essay',
    departmentId: 'business-econ',
    courseCode: 'Phil1011',
    courseTitle: 'Logic & Critical Thinking',
    title: 'Deductive Syllogisms & Fallacy Analysis',
    instructions: 'Submit structured argument analysis in PDF or DOCX format.',
    dueDate: 'Dec 14, 2026 · 17:00',
    maxPoints: 20,
    allowedTypes: '.pdf,.docx,image/*',
  },
  {
    id: 'asgn_hwre3022_basin',
    departmentId: 'hydraulic-civil',
    courseCode: 'HWRE3022',
    courseTitle: 'Open Channel Hydraulics',
    title: 'Kulfo Weir Discharge Calculation Sheet',
    instructions: 'Capture handwritten calculation sheets directly from mobile camera or attach PDF spreadsheet export.',
    dueDate: 'Dec 15, 2026 · 16:00',
    maxPoints: 15,
    allowedTypes: '.pdf,.xlsx,image/*',
  },
];

export const STARTER_FOLDERS: StarterFolder[] = [
  {
    id: 'fld_ln_maths',
    name: 'Maths — Lecture Notes',
    category: 'Lecture Notes',
    departmentId: 'natural-sciences',
    courseCode: 'Math1011',
  },
  {
    id: 'fld_ln_physics',
    name: 'Physics — Lecture Notes',
    category: 'Lecture Notes',
    departmentId: 'natural-sciences',
    courseCode: 'Phys1011',
  },
  {
    id: 'fld_ln_logic',
    name: 'Logic — Lecture Notes',
    category: 'Lecture Notes',
    departmentId: 'business-econ',
    courseCode: 'Phil1011',
  },
  {
    id: 'fld_ln_english',
    name: 'English — Lecture Notes',
    category: 'Lecture Notes',
    departmentId: 'business-econ',
    courseCode: 'Engl1011',
  },
  {
    id: 'fld_ln_psychology',
    name: 'Psychology — Lecture Notes',
    category: 'Lecture Notes',
    departmentId: 'medicine-hs',
    courseCode: 'Psyc1011',
  },
  {
    id: 'fld_ln_geography',
    name: 'Geography — Lecture Notes',
    category: 'Lecture Notes',
    departmentId: 'agricultural-sci',
    courseCode: 'Geog1011',
  },
  {
    id: 'fld_ex_maths',
    name: 'Maths — Past Exams',
    category: 'Past Exams',
    departmentId: 'natural-sciences',
    courseCode: 'Math1011',
  },
  {
    id: 'fld_ex_physics',
    name: 'Physics — Past Exams',
    category: 'Past Exams',
    departmentId: 'natural-sciences',
    courseCode: 'Phys1011',
  },
  {
    id: 'fld_ex_logic',
    name: 'Logic — Past Exams',
    category: 'Past Exams',
    departmentId: 'business-econ',
    courseCode: 'Phil1011',
  },
  {
    id: 'fld_ex_english',
    name: 'English — Past Exams',
    category: 'Past Exams',
    departmentId: 'business-econ',
    courseCode: 'Engl1011',
  },
  {
    id: 'fld_ex_psychology',
    name: 'Psychology — Past Exams',
    category: 'Past Exams',
    departmentId: 'medicine-hs',
    courseCode: 'Psyc1011',
  },
  {
    id: 'fld_ex_geography',
    name: 'Geography — Past Exams',
    category: 'Past Exams',
    departmentId: 'agricultural-sci',
    courseCode: 'Geog1011',
  },
  {
    id: 'fld_lab_freshman',
    name: 'Freshman Physics Lab Manuals',
    category: 'Lab Manuals',
    departmentId: 'freshman',
    courseCode: 'Phys1011',
  },
  {
    id: 'fld_mat_hydraulics',
    name: 'Hydraulics Course Materials',
    category: 'Course Materials',
    departmentId: 'hydraulic-civil',
    courseCode: 'HWRE3022',
  },
];

export const STARTER_MATERIALS: StarterMaterial[] = [
  {
    id: 'mat_ln_maths_ch1',
    folderId: 'fld_ln_maths',
    title: 'Maths Ch. 1–4: Limits, Derivatives & Matrix Algebra',
    courseCode: 'Math1011',
    departmentId: 'natural-sciences',
    fileName: 'Math1011_Calculus_Matrices_Notes.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 1640000,
    notes: 'Complete lecture slide deck covering propositional sets, limits, derivatives, and linear systems.',
    starred: true,
    cachedOffline: true,
  },
  {
    id: 'mat_ex_maths_2025',
    folderId: 'fld_ex_maths',
    title: 'Maths Final Exam 2025 + Worked Solutions',
    courseCode: 'Math1011',
    departmentId: 'natural-sciences',
    fileName: 'Math1011_2025_Final_Exam_Key.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 980400,
    notes: 'Includes step-by-step integration and determinant solution sheets.',
    starred: true,
    cachedOffline: true,
  },
  {
    id: 'mat_ln_physics_mech',
    folderId: 'fld_ln_physics',
    title: 'Physics Unit 2: Kinematics, Dynamics & Energy Conservation',
    courseCode: 'Phys1011',
    departmentId: 'natural-sciences',
    fileName: 'Phys1011_Mechanics_Lecture_Notes.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 1920500,
    notes: 'Vector decomposition, Newton laws, rotational motion, and fluid statics.',
    starred: false,
    cachedOffline: true,
  },
  {
    id: 'mat_ex_physics_mid',
    folderId: 'fld_ex_physics',
    title: 'Physics Midterm & Final Question Bank (2023–2025)',
    courseCode: 'Phys1011',
    departmentId: 'natural-sciences',
    fileName: 'Phys1011_Past_Exams_Bundle.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 1140200,
    notes: 'Past AMU Abaya Campus examination papers with formula sheet.',
    starred: true,
    cachedOffline: true,
  },
  {
    id: 'mat_ln_logic_ch2',
    folderId: 'fld_ln_logic',
    title: 'Logic & Critical Thinking: Categorical Syllogisms & Fallacies',
    courseCode: 'Phil1011',
    departmentId: 'business-econ',
    fileName: 'Phil1011_Logic_Syllogisms_Notes.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 845000,
    notes: 'Informal fallacies, truth tables, Venn diagrams, and validity proofs.',
    starred: false,
    cachedOffline: true,
  },
  {
    id: 'mat_ex_logic_2025',
    folderId: 'fld_ex_logic',
    title: 'Logic 2025 Final Exam & Truth-Table Answer Guide',
    courseCode: 'Phil1011',
    departmentId: 'business-econ',
    fileName: 'Phil1011_2025_Final_Exam.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 620000,
    notes: '40 multiple-choice and 5 formal deduction proofs.',
    starred: false,
    cachedOffline: true,
  },
  {
    id: 'mat_ln_english_comm',
    folderId: 'fld_ln_english',
    title: 'Communicative English: Academic Essay & Grammar Guide',
    courseCode: 'Engl1011',
    departmentId: 'business-econ',
    fileName: 'Engl1011_Academic_Writing_Notes.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 760000,
    notes: 'Reading comprehension strategies, thesis structuring, and active/passive voice.',
    starred: false,
    cachedOffline: true,
  },
  {
    id: 'mat_ex_english_2025',
    folderId: 'fld_ex_english',
    title: 'English Past Midterm & Comprehension Exam Pack',
    courseCode: 'Engl1011',
    departmentId: 'business-econ',
    fileName: 'Engl1011_Past_Exams.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 590000,
    notes: 'Annotated sample passages and grammar review exercises.',
    starred: false,
    cachedOffline: true,
  },
  {
    id: 'mat_ln_psych_cog',
    folderId: 'fld_ln_psychology',
    title: 'Psychology: Learning, Memory, Motivation & Personality',
    courseCode: 'Psyc1011',
    departmentId: 'medicine-hs',
    fileName: 'Psyc1011_General_Psychology_Notes.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 1120000,
    notes: 'Classical & operant conditioning, cognitive stages, and stress coping.',
    starred: true,
    cachedOffline: true,
  },
  {
    id: 'mat_ex_psych_2025',
    folderId: 'fld_ex_psychology',
    title: 'Psychology Final Exam Review & Case Questions',
    courseCode: 'Psyc1011',
    departmentId: 'medicine-hs',
    fileName: 'Psyc1011_2025_Exam_Review.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 715000,
    notes: 'Includes 60 practice MCQs and short-answer rubrics.',
    starred: false,
    cachedOffline: true,
  },
  {
    id: 'mat_ln_geog_horn',
    folderId: 'fld_ln_geography',
    title: 'Geography: Ethiopian Rift Valley, Climate & Drainage Basins',
    courseCode: 'Geog1011',
    departmentId: 'agricultural-sci',
    fileName: 'Geog1011_Ethiopia_Horn_Notes.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 1580000,
    notes: 'Detailed Rift Valley lakes (Abaya & Chamo) physiography and agro-ecological zones.',
    starred: true,
    cachedOffline: true,
  },
  {
    id: 'mat_ex_geog_2025',
    folderId: 'fld_ex_geography',
    title: 'Geography 2025 Final Exam + Topographic Map Exercise',
    courseCode: 'Geog1011',
    departmentId: 'agricultural-sci',
    fileName: 'Geog1011_2025_Final_Exam.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 890000,
    notes: 'Past exam paper covering drainage systems, climate zones, and population distribution.',
    starred: false,
    cachedOffline: true,
  },
  {
    id: 'mat_freshman_physics_lab',
    folderId: 'fld_lab_freshman',
    title: 'Lab 03 — Mechanics, Pendulum & Measurement Uncertainty',
    courseCode: 'Phys1011',
    departmentId: 'freshman',
    fileName: 'Phys1011_Lab03_Mechanics_Manual.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 1320500,
    notes: 'Includes apparatus setup guide, error-bar calculations, and Freshman lab rubric.',
    starred: false,
    cachedOffline: true,
  },
  {
    id: 'mat_hydraulics_guide',
    folderId: 'fld_mat_hydraulics',
    title: 'Open Channel Flow Equations & Field Lab Guide',
    courseCode: 'HWRE3022',
    departmentId: 'hydraulic-civil',
    fileName: 'HWRE3022_Channel_Hydraulics_Guide.pdf',
    fileType: 'application/pdf',
    fileSizeBytes: 2150400,
    notes: 'Prepared for Main Campus Hydraulics Laboratory sessions.',
    starred: false,
    cachedOffline: true,
  },
];
