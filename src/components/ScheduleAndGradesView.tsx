import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calculator,
  Clock,
  GraduationCap,
  Layers,
  Maximize2,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { AMU_DEPARTMENTS, type CampusName } from '../data/amuData';
import { vaultGet, vaultSet } from '../lib/offlineVault';

const SCHEDULE_CAMPUSES: readonly CampusName[] = [
  'Main Campus',
  'Abaya Campus',
  'Kuflo Campus',
];

const MAIN_CAMPUS_SECTIONS = Array.from({ length: 25 }, (_, i) => i + 1);

interface SectionSheetEntry {
  title: string;
  subtitle: string;
  images: {
    src: string;
    label: string;
    alt: string;
  }[];
}

const SECTION_SHEETS: Record<number, SectionSheetEntry> = {
  3: {
    title: 'Main Campus · Section 3 (NSSTR2019_3 · Room LH-Q:003)',
    subtitle: 'Official posted section sheet and weekly class timetable',
    images: [
      {
        src: '/assets/aistudio/IMG_20261026_124621_747_ac42f774.jpg',
        label: 'Section 3 Roster & Weekly Schedule',
        alt: 'Arba Minch University Main Campus Section 3 student list and weekly course schedule for Room LH-Q:003',
      },
    ],
  },
  19: {
    title: 'Main Campus · Section 19 (NSSTR2019_19 · Room LH-Q:301)',
    subtitle: 'Official posted student roster and weekly class timetable',
    images: [
      {
        src: '/assets/aistudio/IMG_20261206_224145_383_3a6cc52c.jpg',
        label: 'Section 19 Student List (NS2019 Main 19)',
        alt: 'Arba Minch University Main Campus Section 19 student roster NS2019 Main 19',
      },
      {
        src: '/assets/aistudio/IMG_20261206_224145_058_5a07bfb4.jpg',
        label: 'Section 19 Weekly Timetable (Room LH-Q:301)',
        alt: 'Arba Minch University Main Campus Section 19 weekly course schedule for Room LH-Q:301',
      },
    ],
  },
};

export const ScheduleView: React.FC = () => {
  const { profile, selectedDepartmentId, effectiveOffline, announce } = usePortal();
  const [selectedCampus, setSelectedCampus] = useState<CampusName>(profile.campus || 'Main Campus');
  const [selectedSection, setSelectedSection] = useState<number>(1);
  const [sectionHydrated, setSectionHydrated] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<{ src: string; alt: string; title: string } | null>(null);

  const sectionStorageKey = `student_schedule_section_${profile.uid}`;

  useEffect(() => {
    setSelectedCampus(profile.campus || 'Main Campus');
  }, [profile.campus]);

  useEffect(() => {
    let active = true;
    async function loadSavedSection() {
      const saved = await vaultGet<number>(sectionStorageKey);
      if (!active) return;
      if (typeof saved === 'number' && saved >= 1 && saved <= 25) {
        setSelectedSection(saved);
      } else {
        setSelectedSection(1);
      }
      setSectionHydrated(true);
    }
    void loadSavedSection();
    return () => {
      active = false;
    };
  }, [sectionStorageKey]);

  useEffect(() => {
    if (!sectionHydrated) return;
    void vaultSet(sectionStorageKey, selectedSection);
  }, [sectionHydrated, sectionStorageKey, selectedSection]);

  const activeDept = AMU_DEPARTMENTS.find((d) => d.id === selectedDepartmentId) ?? AMU_DEPARTMENTS[0];
  const isMainCampus = selectedCampus === 'Main Campus';
  const activeSectionSheet = isMainCampus ? SECTION_SHEETS[selectedSection] : undefined;

  const campusChoices = useMemo<CampusName[]>(() => {
    if (SCHEDULE_CAMPUSES.includes(selectedCampus)) {
      return [...SCHEDULE_CAMPUSES];
    }
    return [...SCHEDULE_CAMPUSES, selectedCampus];
  }, [selectedCampus]);

  const handleSelectSection = (sec: number) => {
    setSelectedSection(sec);
    announce(`Main Campus Section ${sec} selected.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {activeDept.name} ·{' '}
          {isMainCampus ? `Main Campus · Section ${selectedSection}` : `${selectedCampus} · On work, wait`} ·{' '}
          {effectiveOffline ? 'Offline Cache' : 'Synced'}
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Course Schedule
        </h2>
      </div>

      {/* Campus & Section Selection Bar */}
      <section
        aria-label="Campus and Section Selection"
        className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Building2 className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>Campus</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {campusChoices.map((campusOption) => {
                const active = selectedCampus === campusOption;
                return (
                  <button
                    key={campusOption}
                    type="button"
                    onClick={() => setSelectedCampus(campusOption)}
                    className={`min-h-[40px] whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-teal-700 bg-teal-50 text-teal-900 dark:border-teal-500 dark:bg-teal-950/50 dark:text-teal-200'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {campusOption}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 lg:min-w-[260px]">
            <label
              htmlFor="schedule-section-select"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <Layers className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>Choose Section</span>
            </label>
            {isMainCampus ? (
              <select
                id="schedule-section-select"
                value={selectedSection}
                onChange={(e) => handleSelectSection(Number(e.target.value))}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {MAIN_CAMPUS_SECTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    Section {sec} (Main Campus)
                  </option>
                ))}
              </select>
            ) : (
              <div
                id="schedule-section-select"
                className="flex min-h-[42px] items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
              >
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>On work, wait</span>
              </div>
            )}
          </div>
        </div>

        {isMainCampus && (
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
            <p className="mb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Main Campus Sections (1 – 25)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {MAIN_CAMPUS_SECTIONS.map((sec) => {
                const active = selectedSection === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handleSelectSection(sec)}
                    aria-pressed={active}
                    className={`min-h-[34px] min-w-[42px] rounded-md border px-2 font-mono text-xs font-semibold tabular-nums transition-colors ${
                      active
                        ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-600 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:text-teal-300'
                    }`}
                  >
                    S{sec}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {activeSectionSheet && (
        <section
          aria-label={activeSectionSheet.title}
          className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              {activeSectionSheet.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeSectionSheet.subtitle}
            </p>
          </div>
          <div className="space-y-4 bg-slate-100 p-3 sm:p-4 dark:bg-slate-950">
            {activeSectionSheet.images.map((img) => (
              <div
                key={img.src}
                className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {img.label}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setZoomedImage({
                        src: img.src,
                        alt: img.alt,
                        title: `${activeSectionSheet.title} — ${img.label}`,
                      })
                    }
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>View Full Size</span>
                  </button>
                </div>
                <div className="p-2 sm:p-3">
                  <img
                    src={img.src}
                    alt={img.alt}
                    onClick={() =>
                      setZoomedImage({
                        src: img.src,
                        alt: img.alt,
                        title: `${activeSectionSheet.title} — ${img.label}`,
                      })
                    }
                    className="mx-auto max-h-[680px] w-full cursor-zoom-in rounded-md object-contain"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {zoomedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Schedule Image Full Size View"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-6"
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="relative flex max-h-[94vh] max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-4 py-2.5 text-white">
              <span className="truncate text-xs font-semibold">
                {zoomedImage.title}
              </span>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                aria-label="Close full size schedule image"
                className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-auto p-2 sm:p-4">
              <img
                src={zoomedImage.src}
                alt={zoomedImage.alt}
                className="mx-auto h-auto max-w-full rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {!isMainCampus && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-8 text-center dark:border-amber-900/50 dark:bg-amber-950/30">
          <Clock className="mx-auto h-9 w-9 text-amber-700 dark:text-amber-300" aria-hidden="true" />
          <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            On work, wait
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Section schedules for {selectedCampus} are currently on work. Please wait for updates or switch to Main Campus to select from Sections 1–25.
          </p>
          <button
            type="button"
            onClick={() => setSelectedCampus('Main Campus')}
            className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            View Main Campus Sections (1–25)
          </button>
        </div>
      )}
    </div>
  );
};

interface GpaCourseRow {
  id: string;
  course: string;
  credits: string;
  score: string;
  letterGrade: string;
}

const GRADE_SCALE: { grade: string; points: number; minScore: number }[] = [
  { grade: 'A+', points: 4.0, minScore: 90 },
  { grade: 'A', points: 4.0, minScore: 85 },
  { grade: 'A-', points: 3.75, minScore: 80 },
  { grade: 'B+', points: 3.5, minScore: 75 },
  { grade: 'B', points: 3.0, minScore: 70 },
  { grade: 'B-', points: 2.75, minScore: 65 },
  { grade: 'C+', points: 2.5, minScore: 60 },
  { grade: 'C', points: 2.0, minScore: 50 },
  { grade: 'C-', points: 1.75, minScore: 45 },
  { grade: 'D', points: 1.0, minScore: 40 },
  { grade: 'F', points: 0.0, minScore: 0 },
];

const GRADE_POINTS_MAP = new Map<string, number>(
  GRADE_SCALE.map((item) => [item.grade, item.points]),
);

function scoreToLetter(scoreVal: string): string {
  if (!scoreVal.trim()) return '';
  const n = Number(scoreVal);
  if (Number.isNaN(n) || n < 0 || n > 100) return '';
  for (const item of GRADE_SCALE) {
    if (n >= item.minScore) return item.grade;
  }
  return 'F';
}

const DEFAULT_FRESHMAN_COURSES = [
  'Math 1011',
  'phys-1011',
  'FLEn 1011',
  'LoCT 1011',
  'Psyc 1011',
  'GeES 1011',
] as const;

function createBlankRow(index: number, courseName = ''): GpaCourseRow {
  return {
    id: `gpa_row_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    course: courseName,
    credits: '3',
    score: '',
    letterGrade: '',
  };
}

function createDefaultRows(): GpaCourseRow[] {
  return DEFAULT_FRESHMAN_COURSES.map((courseName, idx) => createBlankRow(idx, courseName));
}

function getStandingLabel(gpa: number | null): string {
  if (gpa === null) return 'Enter grades below';
  if (gpa >= 3.75) return 'Very Great Distinction';
  if (gpa >= 3.5) return 'Great Distinction';
  if (gpa >= 3.25) return 'Distinction';
  if (gpa >= 2.0) return 'Good Standing';
  return 'Academic Warning';
}

export const GradesView: React.FC = () => {
  const { profile, announce } = usePortal();
  const storageKey = `student_gpa_rows_v2_${profile.uid}`;

  const [rows, setRows] = useState<GpaCourseRow[]>(() => createDefaultRows());
  const [hydrated, setHydrated] = useState(false);
  const [calcNotice, setCalcNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadSavedRows() {
      const saved = await vaultGet<GpaCourseRow[]>(storageKey);
      if (!active) return;
      if (Array.isArray(saved) && saved.length > 0) {
        setRows(saved);
      } else {
        setRows(createDefaultRows());
      }
      setHydrated(true);
    }
    void loadSavedRows();
    return () => {
      active = false;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    void vaultSet(storageKey, rows);
  }, [hydrated, rows, storageKey]);

  const stats = useMemo(() => {
    let totalCredits = 0;
    let totalQualityPoints = 0;
    let gradedCourses = 0;

    for (const row of rows) {
      const creditsNum = Number(row.credits);
      const pts = GRADE_POINTS_MAP.get(row.letterGrade);
      if (creditsNum > 0 && pts !== undefined) {
        totalCredits += creditsNum;
        totalQualityPoints += creditsNum * pts;
        gradedCourses += 1;
      }
    }

    const gpaValue = totalCredits > 0 ? totalQualityPoints / totalCredits : null;
    return {
      totalCredits,
      totalQualityPoints,
      gradedCourses,
      gpaValue,
      gpaFormatted: gpaValue !== null ? gpaValue.toFixed(2) : '--',
      standing: getStandingLabel(gpaValue),
    };
  }, [rows]);

  const updateRow = (id: string, patch: Partial<GpaCourseRow>) => {
    setCalcNotice(null);
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const next = { ...row, ...patch };
        if (patch.score !== undefined) {
          const derived = scoreToLetter(patch.score);
          next.letterGrade = derived;
        }
        return next;
      }),
    );
  };

  const handleAddRow = () => {
    setCalcNotice(null);
    setRows((prev) => [...prev, createBlankRow(prev.length)]);
  };

  const handleRemoveRow = (id: string) => {
    setCalcNotice(null);
    setRows((prev) => {
      const remaining = prev.filter((r) => r.id !== id);
      return remaining.length > 0 ? remaining : createDefaultRows();
    });
  };

  const handleClearAll = () => {
    const fresh = createDefaultRows();
    setRows(fresh);
    setCalcNotice('All scores and grades cleared. Credit hours remain 3 per course.');
    announce('Grades cleared.');
  };

  const handleCalculateGpa = () => {
    if (stats.gpaValue === null) {
      setCalcNotice('Enter credit hours and either a score (0–100) or a letter grade for at least one course.');
      return;
    }
    const msg = `Calculated GPA: ${stats.gpaFormatted} / 4.00 across ${stats.totalCredits} credit hours (${stats.standing}).`;
    setCalcNotice(msg);
    announce(msg);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Personal GPA Calculator · AMU 4.00 Grading Scale
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Grades &amp; GPA Calculator
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAddRow}
            className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Plus className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>Add Course</span>
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Clear All</span>
          </button>
          <button
            type="button"
            onClick={handleCalculateGpa}
            className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            <span>Calculate GPA</span>
          </button>
        </div>
      </div>

      {/* GPA Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Calculated GPA</p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-teal-700 dark:text-teal-400">
            {stats.gpaFormatted}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Credit Hours</p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {stats.totalCredits}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Standing ({stats.gradedCourses} courses)</p>
          <p className="mt-1 flex items-center gap-2 font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            <GraduationCap className="h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span className="truncate">{stats.standing}</span>
          </p>
        </div>
      </div>

      {calcNotice && (
        <div
          role="status"
          className="rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-medium text-teal-900 dark:border-teal-900/60 dark:bg-teal-950/30 dark:text-teal-200"
        >
          {calcNotice}
        </div>
      )}

      {/* Blank Editable Course & Grade Ledger */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Course (Optional)</th>
                <th className="px-4 py-3 font-medium">Credits</th>
                <th className="px-4 py-3 font-medium">Score (0–100)</th>
                <th className="px-4 py-3 font-medium">Letter Grade</th>
                <th className="px-4 py-3 text-right font-medium">Quality Points</th>
                <th className="px-4 py-3 text-right font-medium">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row, index) => {
                const creditsNum = Number(row.credits);
                const pts = GRADE_POINTS_MAP.get(row.letterGrade);
                const rowQualityPoints =
                  creditsNum > 0 && pts !== undefined ? (creditsNum * pts).toFixed(2) : '--';

                return (
                  <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        maxLength={80}
                        value={row.course}
                        onChange={(e) => updateRow(row.id, { course: e.target.value })}
                        placeholder={`Course ${index + 1}`}
                        aria-label={`Course ${index + 1} name`}
                        className="min-h-[42px] w-full min-w-[170px] rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={1}
                        max={10}
                        step={1}
                        inputMode="numeric"
                        value={row.credits}
                        onChange={(e) => updateRow(row.id, { credits: e.target.value })}
                        placeholder="Cr"
                        aria-label={`Course ${index + 1} credit hours`}
                        className="min-h-[42px] w-20 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.5"
                        inputMode="decimal"
                        value={row.score}
                        onChange={(e) => updateRow(row.id, { score: e.target.value })}
                        placeholder="0–100"
                        aria-label={`Course ${index + 1} score`}
                        className="min-h-[42px] w-24 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={row.letterGrade}
                        onChange={(e) => updateRow(row.id, { letterGrade: e.target.value })}
                        aria-label={`Course ${index + 1} letter grade`}
                        className="min-h-[42px] min-w-[130px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        <option value="">Select grade</option>
                        {GRADE_SCALE.map((g) => (
                          <option key={g.grade} value={g.grade}>
                            {g.grade} ({g.points.toFixed(2)})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {rowQualityPoints}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.id)}
                        aria-label={`Remove course ${index + 1}`}
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Grading Scale: A+ / A (85–100) = 4.00 · A- (80–84) = 3.75 · B+ (75–79) = 3.50 · B (70–74) = 3.00 · B- (65–69) = 2.75 · C+ (60–64) = 2.50 · C (50–59) = 2.00 · C- (45–49) = 1.75 · D (40–44) = 1.00 · F (&lt;40) = 0.00.
      </p>
    </div>
  );
};

