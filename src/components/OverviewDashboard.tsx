import React from 'react';
import { usePortal } from '../context/PortalContext';
import { AMU_DEPARTMENTS } from '../data/amuData';
import { AmuUniversityLogo } from './AmuUniversityLogo';

export type PortalTab =
  | 'overview'
  | 'schedules'
  | 'grades'
  | 'folders'
  | 'assignments'
  | 'news'
  | 'settings';

const HOME_SHORTCUTS: { id: Exclude<PortalTab, 'overview'>; label: string }[] = [
  { id: 'schedules', label: 'Schedules' },
  { id: 'grades', label: 'Grades' },
  { id: 'folders', label: 'Notes & Exams' },
  { id: 'assignments', label: 'Upload Work' },
  { id: 'news', label: 'Campus News' },
  { id: 'settings', label: 'Profile & Settings' },
];

export const OverviewDashboard: React.FC<{
  onNavigate: (tab: PortalTab) => void;
  onOpenAssistant: (initialPrompt?: string) => void;
}> = ({ onNavigate, onOpenAssistant }) => {
  const { profile, selectedDepartmentId } = usePortal();

  const activeDept =
    AMU_DEPARTMENTS.find((d) => d.id === selectedDepartmentId) ?? AMU_DEPARTMENTS[0];

  return (
    <div className="flex min-h-[calc(100vh-11rem)] items-center justify-center py-8">
      <section
        aria-label="Arba Minch University Home"
        className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center sm:px-12 sm:py-16 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mx-auto flex justify-center">
          <AmuUniversityLogo className="h-28 w-28 sm:h-32 sm:w-32" />
        </div>

        <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-slate-900 [text-wrap:balance] sm:text-4xl dark:text-slate-100">
          Arba Minch University
        </h1>

        <div className="mt-6 border-t border-slate-100 pt-6 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Signed in student
          </p>
          <p className="mt-1.5 font-display text-xl font-semibold text-teal-800 sm:text-2xl dark:text-teal-300">
            {profile.displayName}
          </p>
          <p className="mt-2 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {profile.studentId} · {activeDept.name} · {activeDept.campus}
          </p>
        </div>

        <nav
          aria-label="Portal Sections"
          className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-slate-100 pt-6 dark:border-slate-800"
        >
          {HOME_SHORTCUTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="min-h-[40px] whitespace-nowrap shrink-0 text-xs font-medium text-slate-600 underline-offset-4 transition-colors hover:text-teal-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-slate-300 dark:hover:text-teal-300"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onOpenAssistant()}
            className="min-h-[40px] whitespace-nowrap shrink-0 text-xs font-semibold text-teal-700 underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-teal-400"
          >
            Academic Assistant
          </button>
        </nav>
      </section>
    </div>
  );
};
