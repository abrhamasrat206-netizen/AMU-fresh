import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  Folder,
  FolderPlus,
  Search,
  Star,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { usePortal, type FolderItem } from '../context/PortalContext';
import { AMU_DEPARTMENTS, CORE_STUDY_COURSES } from '../data/amuData';

const FOLDER_CATEGORIES: FolderItem['category'][] = [
  'Lecture Notes',
  'Past Exams',
  'Lab Manuals',
  'Course Materials',
  'Custom',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const MaterialsFoldersView: React.FC = () => {
  const {
    folders,
    materials,
    selectedDepartmentId,
    createFolder,
    addStudyMaterial,
    toggleMaterialStar,
    toggleMaterialOfflineCache,
    moveMaterialToFolder,
    deleteMaterial,
    downloadStoredFile,
  } = usePortal();

  const [categoryFilter, setCategoryFilter] = useState<'All' | FolderItem['category']>('All');
  const [courseFilter, setCourseFilter] = useState<string>('All');
  const [activeFolderId, setActiveFolderId] = useState<string | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [showNewFolder, setShowNewFolder] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderCategory, setFolderCategory] = useState<FolderItem['category']>('Lecture Notes');
  const [folderCourse, setFolderCourse] = useState('Math1011');

  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [matTitle, setMatTitle] = useState('');
  const [matFolderId, setMatFolderId] = useState<string>(folders[0]?.id || '');
  const [matCourseCode, setMatCourseCode] = useState('Math1011');
  const [matNotes, setMatNotes] = useState('');
  const [matFile, setMatFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const visibleFolders = useMemo(() => {
    return folders.filter((f) => {
      if (categoryFilter !== 'All' && f.category !== categoryFilter) return false;
      if (courseFilter !== 'All' && f.courseCode !== courseFilter) return false;
      return true;
    });
  }, [folders, categoryFilter, courseFilter]);

  const visibleMaterials = useMemo(() => {
    return materials.filter((m) => {
      if (activeFolderId !== 'All' && m.folderId !== activeFolderId) return false;
      if (activeFolderId === 'All') {
        const parentFolder = folders.find((f) => f.id === m.folderId);
        if (categoryFilter !== 'All' && parentFolder?.category !== categoryFilter) return false;
        if (courseFilter !== 'All' && m.courseCode !== courseFilter) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          m.title.toLowerCase().includes(q) ||
          m.courseCode.toLowerCase().includes(q) ||
          m.fileName.toLowerCase().includes(q) ||
          m.notes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [materials, activeFolderId, folders, categoryFilter, courseFilter, searchQuery]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    setBusy(true);
    await createFolder({
      name: folderName,
      category: folderCategory,
      departmentId: selectedDepartmentId,
      courseCode: folderCourse,
    });
    setFolderName('');
    setShowNewFolder(false);
    setBusy(false);
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim() || !matFolderId) return;
    setBusy(true);
    await addStudyMaterial({
      folderId: matFolderId,
      title: matTitle,
      courseCode: matCourseCode,
      departmentId: selectedDepartmentId,
      notes: matNotes,
      file: matFile,
    });
    setMatTitle('');
    setMatNotes('');
    setMatFile(null);
    setShowAddMaterial(false);
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organized by Course &amp; Folder · Cloud Synced &amp; Offline Cached
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Lecture Notes, Past Exams &amp; Materials
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowNewFolder((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <FolderPlus className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>New Folder</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!matFolderId && folders[0]) setMatFolderId(folders[0].id);
              setShowAddMaterial((v) => !v);
            }}
            className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            <span>Add Material</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {(['All', ...FOLDER_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategoryFilter(cat);
              setActiveFolderId('All');
            }}
            className={`min-h-[38px] whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              categoryFilter === cat
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Course Selector specifically for Maths, Physics, Logic, English, Psychology, Geography */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Filter by Subject Course (Lecture Notes &amp; Past Exams)
          </p>
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes or exams..."
              aria-label="Search study materials"
              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCourseFilter('All');
              setActiveFolderId('All');
            }}
            className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors ${
              courseFilter === 'All'
                ? 'bg-teal-700 text-white dark:bg-teal-600'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            All Courses
          </button>
          {CORE_STUDY_COURSES.map((course) => (
            <button
              key={course.code}
              type="button"
              onClick={() => {
                setCourseFilter(course.code);
                setActiveFolderId('All');
              }}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                courseFilter === course.code
                  ? 'bg-teal-700 text-white dark:bg-teal-600'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {course.label}
            </button>
          ))}
        </div>
      </div>

      {/* Create Folder Form */}
      {showNewFolder && (
        <form
          onSubmit={handleCreateFolder}
          className="grid grid-cols-1 gap-3 rounded-xl border border-teal-200 bg-teal-50/40 p-4 sm:grid-cols-4 dark:border-teal-900/50 dark:bg-teal-950/20"
        >
          <input
            type="text"
            required
            maxLength={80}
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            placeholder="Folder name (e.g. Maths Calculus Quiz)"
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 sm:col-span-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <select
            value={folderCategory}
            onChange={(e) => setFolderCategory(e.target.value as FolderItem['category'])}
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {FOLDER_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              value={folderCourse}
              onChange={(e) => setFolderCourse(e.target.value)}
              className="min-h-[42px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {CORE_STUDY_COURSES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label} ({c.code})
                </option>
              ))}
              <option value="HWRE3022">HWRE3022</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Create
            </button>
          </div>
        </form>
      )}

      {/* Add Material Form */}
      {showAddMaterial && (
        <form
          onSubmit={handleAddMaterial}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Add Lecture Note, Exam Paper, or Course File
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              maxLength={120}
              value={matTitle}
              onChange={(e) => setMatTitle(e.target.value)}
              placeholder="Title (e.g. Physics Chapter 4 Optics)"
              className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <select
              value={matFolderId}
              onChange={(e) => setMatFolderId(e.target.value)}
              className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.category})
                </option>
              ))}
            </select>
            <select
              value={matCourseCode}
              onChange={(e) => setMatCourseCode(e.target.value)}
              className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {CORE_STUDY_COURSES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label} ({c.code})
                </option>
              ))}
              <option value="HWRE3022">HWRE3022</option>
            </select>
          </div>
          <textarea
            rows={2}
            maxLength={1000}
            value={matNotes}
            onChange={(e) => setMatNotes(e.target.value)}
            placeholder="Study summary or key exam formulas (stored offline & synced to cloud)..."
            className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <input
              type="file"
              onChange={(e) => setMatFile(e.target.files?.[0] ?? null)}
              className="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-800 dark:text-slate-300 dark:file:bg-slate-800 dark:file:text-slate-100"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAddMaterial(false)}
                className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[40px] rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Save to Folder
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Folder Grid */}
      <section aria-label="Folders">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Folders ({visibleFolders.length})
          </h3>
          {activeFolderId !== 'All' && (
            <button
              type="button"
              onClick={() => setActiveFolderId('All')}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              Show All Folders
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleFolders.map((folder) => {
            const count = materials.filter((m) => m.folderId === folder.id).length;
            const isSelected = activeFolderId === folder.id;
            const deptName =
              AMU_DEPARTMENTS.find((d) => d.id === folder.departmentId)?.shortName || 'General';
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => setActiveFolderId(isSelected ? 'All' : folder.id)}
                className={`flex min-h-[76px] items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-teal-600 bg-teal-50/70 dark:border-teal-500 dark:bg-teal-950/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                }`}
              >
                <Folder
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    isSelected
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {folder.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {folder.category} · {folder.courseCode} · {deptName} ·{' '}
                    <span className="font-mono tabular-nums">{count}</span> items
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Materials List */}
      <section aria-label="Study Materials">
        <h3 className="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Files &amp; Notes ({visibleMaterials.length})
        </h3>
        {visibleMaterials.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
            <FileText className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
              No study materials in this view yet
            </p>
            <button
              type="button"
              onClick={() => setShowAddMaterial(true)}
              className="mt-3 min-h-[40px] rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white"
            >
              Add First Material
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {visibleMaterials.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {item.courseCode} · {item.fileName} ·{' '}
                    <span className="font-mono tabular-nums">{formatBytes(item.fileSizeBytes)}</span>
                    {item.cachedOffline ? ' · Saved Offline' : ''}
                  </p>
                  {item.notes && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Move ${item.title} to folder`}
                    value={item.folderId}
                    onChange={(e) => moveMaterialToFolder(item.id, e.target.value)}
                    className="min-h-[38px] max-w-[160px] rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                  >
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => toggleMaterialOfflineCache(item.id)}
                    aria-label={item.cachedOffline ? 'Remove offline copy' : 'Cache for offline travel'}
                    className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                      item.cachedOffline
                        ? 'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.cachedOffline ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Offline</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleMaterialStar(item.id)}
                    aria-label={item.starred ? 'Remove star' : 'Star material'}
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Star
                      className={`h-4 w-4 ${item.starred ? 'fill-amber-500 text-amber-500' : ''}`}
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadStoredFile(item.id, item.fileName, item.notes)}
                    aria-label={`Download ${item.fileName}`}
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteMaterial(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
