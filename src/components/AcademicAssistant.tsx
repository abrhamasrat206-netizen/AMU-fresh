import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpenCheck,
  Database,
  MessageSquareText,
  Send,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { usePortal, type FolderItem, type StudyMaterialItem, type SubmissionItem } from '../context/PortalContext';
import {
  AMU_ASSIGNMENTS,
  AMU_DEPARTMENTS,
  AMU_NEWS,
  AMU_SCHEDULES,
  type AssignmentTask,
  type CampusNewsItem,
  type CourseScheduleItem,
  type Department,
} from '../data/amuData';
import { vaultGet } from '../lib/offlineVault';

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  error?: boolean;
}

interface ParsedAcademicCache {
  department: Department;
  allDepartments: Pick<Department, 'id' | 'name' | 'campus' | 'headName' | 'headOfficeHours'>[];
  schedules: CourseScheduleItem[];
  folders: Pick<FolderItem, 'id' | 'name' | 'category' | 'courseCode' | 'departmentId'>[];
  materials: Pick<
    StudyMaterialItem,
    'title' | 'courseCode' | 'departmentId' | 'fileName' | 'notes' | 'cachedOffline'
  >[];
  assignments: AssignmentTask[];
  submissions: Pick<SubmissionItem, 'assignmentId' | 'courseCode' | 'fileName' | 'status'>[];
  announcements: CampusNewsItem[];
  sourceLabel: string;
}

const QUICK_PROMPTS = [
  'What are my upcoming assignment deadlines?',
  'List instructor office hours for my department.',
  'Summarize recent department announcements.',
  'Which Maths & Physics notes and exams are cached?',
];

function formatAssistantLines(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-xs leading-relaxed sm:text-sm">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600 dark:bg-teal-400" />
              <span>{line.slice(2)}</span>
            </div>
          );
        }
        return <p key={idx}>{line}</p>;
      })}
    </div>
  );
}

export const AcademicAssistantPanel: React.FC<{
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
  onClose?: () => void;
}> = ({ initialPrompt, onClearInitialPrompt, onClose }) => {
  const {
    authToken,
    profile,
    selectedDepartmentId,
    folders,
    materials,
    submissions,
    effectiveOffline,
    announce,
  } = usePortal();

  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Ask about your cached course schedule, instructor office hours, upcoming deadlines, study folders (Maths, Physics, Logic, English, Psychology, Geography), or department announcements.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSources, setShowSources] = useState(false);
  const [parsedCache, setParsedCache] = useState<ParsedAcademicCache | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastInitialRef = useRef<string | null>(null);

  // Parse IndexedDB cached schedules, materials, deadlines, and announcements
  useEffect(() => {
    let active = true;
    async function loadCachedContext() {
      const [
        cachedSchedules,
        cachedAssignments,
        cachedNews,
        cachedDepartments,
        cachedFolders,
        cachedMaterials,
        cachedSubmissions,
      ] = await Promise.all([
        vaultGet<CourseScheduleItem[]>('amu_cached_schedules'),
        vaultGet<AssignmentTask[]>('amu_cached_assignments'),
        vaultGet<CampusNewsItem[]>('amu_cached_news'),
        vaultGet<Department[]>('amu_cached_departments'),
        vaultGet<FolderItem[]>('cached_folders'),
        vaultGet<StudyMaterialItem[]>('cached_materials'),
        vaultGet<SubmissionItem[]>('cached_submissions'),
      ]);

      if (!active) return;

      const deptList = cachedDepartments?.length ? cachedDepartments : AMU_DEPARTMENTS;
      const activeDept = deptList.find((d) => d.id === selectedDepartmentId) ?? deptList[0];
      const finalFolders = cachedFolders?.length ? cachedFolders : folders;
      const finalMaterials = cachedMaterials?.length ? cachedMaterials : materials;
      const finalSubmissions = cachedSubmissions?.length ? cachedSubmissions : submissions;

      setParsedCache({
        department: activeDept,
        allDepartments: deptList.map((d) => ({
          id: d.id,
          name: d.name,
          campus: d.campus,
          headName: d.headName,
          headOfficeHours: d.headOfficeHours,
        })),
        schedules: cachedSchedules?.length ? cachedSchedules : AMU_SCHEDULES,
        folders: finalFolders.map((f) => ({
          id: f.id,
          name: f.name,
          category: f.category,
          courseCode: f.courseCode,
          departmentId: f.departmentId,
        })),
        materials: finalMaterials.map((m) => ({
          title: m.title,
          courseCode: m.courseCode,
          departmentId: m.departmentId,
          fileName: m.fileName,
          notes: m.notes,
          cachedOffline: m.cachedOffline,
        })),
        assignments: cachedAssignments?.length ? cachedAssignments : AMU_ASSIGNMENTS,
        submissions: finalSubmissions.map((s) => ({
          assignmentId: s.assignmentId,
          courseCode: s.courseCode,
          fileName: s.fileName,
          status: s.status,
        })),
        announcements: cachedNews?.length ? cachedNews : AMU_NEWS,
        sourceLabel: cachedSchedules ? 'IndexedDB Offline Cache + Live Workspace' : 'Live Workspace Cache',
      });
    }
    void loadCachedContext();
    return () => {
      active = false;
    };
  }, [selectedDepartmentId, folders, materials, submissions]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: AssistantMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    if (effectiveOffline) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: 'Offline travel mode is active. Reconnect to the network to query the AI assistant, or inspect your cached Schedules, Folders, and Campus News directly.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          error: true,
        },
      ]);
      return;
    }

    setLoading(true);
    try {
      const historyPayload = messages
        .filter((m) => m.id !== 'welcome' && !m.error)
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      const resp = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          context: {
            studentName: profile.displayName,
            studentId: profile.studentId,
            activeDepartment: parsedCache?.department,
            departments: parsedCache?.allDepartments,
            cachedSchedules: parsedCache?.schedules,
            cachedFolders: parsedCache?.folders,
            cachedCourseMaterials: parsedCache?.materials,
            upcomingAssignments: parsedCache?.assignments,
            submittedAssignments: parsedCache?.submissions,
            campusAnnouncements: parsedCache?.announcements,
          },
        }),
      });

      const data = (await resp.json()) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        throw new Error(data.error || 'Could not reach the AMU Academic Assistant.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply || '',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      announce('Academic assistant replied.');
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Assistant request failed.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt !== lastInitialRef.current && parsedCache) {
      lastInitialRef.current = initialPrompt;
      void sendQuestion(initialPrompt);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt, parsedCache]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-2.5">
          <BookOpenCheck className="h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="truncate font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              AMU Academic Assistant
            </h2>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {parsedCache?.department.shortName || 'Portal'} · Cached Schedule &amp; Materials
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setMessages((prev) => prev.slice(0, 1))
            }
            aria-label="Clear chat conversation"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close academic assistant"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Cached Context Transparency Strip */}
      <div className="border-b border-slate-100 bg-slate-50 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 truncate text-slate-600 dark:text-slate-300">
            <Database className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span className="truncate">
              Parsed: <span className="font-mono tabular-nums">{parsedCache?.schedules.length ?? 0}</span> classes ·{' '}
              <span className="font-mono tabular-nums">{parsedCache?.materials.length ?? 0}</span> materials ·{' '}
              <span className="font-mono tabular-nums">{parsedCache?.assignments.length ?? 0}</span> deadlines
            </span>
          </span>
          <button
            type="button"
            onClick={() => setShowSources((v) => !v)}
            className="shrink-0 font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            {showSources ? 'Hide' : 'Inspect'}
          </button>
        </div>

        {showSources && parsedCache && (
          <div className="mt-2 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              {parsedCache.sourceLabel}
            </p>
            <p className="mt-1">
              Active Department: {parsedCache.department.name} ({parsedCache.department.headOfficeHours})
            </p>
            <p className="mt-1">
              Cached Announcements: {parsedCache.announcements.length} bulletins · Folders:{' '}
              {parsedCache.folders.length}
            </p>
          </div>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-teal-700 text-white dark:bg-teal-600'
                  : msg.error
                    ? 'border border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                    : 'border border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100'
              }`}
            >
              {formatAssistantLines(msg.text)}
            </div>
            <span className="mt-1 px-1 font-mono text-[11px] tabular-nums text-slate-400">
              {msg.role === 'user' ? 'You' : 'AMU Assistant'} · {msg.timestamp}
            </span>
          </div>
        ))}

        {loading && (
          <div className="flex items-start">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              Parsing cached schedule, office hours, and course materials...
            </div>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="border-t border-slate-100 px-5 py-2.5 dark:border-slate-800">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => void sendQuestion(prompt)}
              className="min-h-[34px] shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-800 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:text-teal-300"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Input Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-200 px-5 py-3.5 pb-safe dark:border-slate-800"
      >
        {effectiveOffline && (
          <WifiOff className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        )}
        <input
          type="text"
          maxLength={1000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            effectiveOffline
              ? 'Offline mode active — reconnect to ask AI'
              : 'Ask about deadlines, office hours, or course notes...'
          }
          aria-label="Ask the AMU Academic Assistant"
          className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-xs text-slate-900 placeholder:text-slate-400 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send question"
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
};

export const AcademicAssistantDrawer: React.FC<{
  open: boolean;
  initialPrompt: string | null;
  onClearInitialPrompt: () => void;
  onClose: () => void;
}> = ({ open, initialPrompt, onClearInitialPrompt, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="AMU Academic Assistant"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 h-full w-full max-w-lg border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <AcademicAssistantPanel
          initialPrompt={initialPrompt}
          onClearInitialPrompt={onClearInitialPrompt}
          onClose={onClose}
        />
      </div>
    </div>
  );
};

export const AcademicAssistantQuickCard: React.FC<{
  onAskQuestion: (prompt: string) => void;
  onOpenDrawer: () => void;
}> = ({ onAskQuestion, onOpenDrawer }) => {
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) {
      onOpenDrawer();
      return;
    }
    const q = draft.trim();
    setDraft('');
    onAskQuestion(q);
  };

  return (
    <section
      aria-label="Academic AI Assistant"
      className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <MessageSquareText className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Ask AMU Academic Assistant
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Parses your cached schedules, office hours, deadlines, and department notes
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenDrawer}
          className="inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          Open Assistant
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <input
          type="text"
          maxLength={400}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about Phys1011 Lab 4 deadline, Dr. Dawit office hours, or Maths past exams..."
          aria-label="Quick question for AMU Academic Assistant"
          className="min-h-[42px] flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
        <button
          type="submit"
          className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-teal-700 dark:hover:bg-teal-600"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ask</span>
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onAskQuestion(q)}
            className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:text-teal-300"
          >
            {q}
          </button>
        ))}
      </div>
    </section>
  );
};
