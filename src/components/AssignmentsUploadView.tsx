import React, { useRef, useState } from 'react';
import { Camera, CheckCircle2, Download, FileUp, Paperclip } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { AMU_ASSIGNMENTS } from '../data/amuData';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AssignmentsUploadView: React.FC = () => {
  const { submissions, submitAssignment, downloadStoredFile, effectiveOffline } = usePortal();
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(AMU_ASSIGNMENTS[0].id);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const activeTask =
    AMU_ASSIGNMENTS.find((a) => a.id === selectedAssignmentId) ?? AMU_ASSIGNMENTS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setFeedback('Please choose a document or capture a photo before submitting.');
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    await submitAssignment({
      assignmentId: activeTask.id,
      courseCode: activeTask.courseCode,
      courseTitle: activeTask.courseTitle,
      departmentId: activeTask.departmentId,
      title: activeTask.title,
      notes,
      file: selectedFile,
    });
    setSelectedFile(null);
    setNotes('');
    setSubmitting(false);
    setFeedback(
      effectiveOffline
        ? 'Saved locally in Offline Queue — will sync automatically when reconnected.'
        : 'Assignment uploaded and synced to your cloud academic record.',
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Direct Mobile Camera Capture &amp; Document Upload · Cross-Device Synced
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Assignment Submissions
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Assignment Selector */}
        <section className="space-y-3 lg:col-span-5">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Open Assignments ({AMU_ASSIGNMENTS.length})
          </h3>
          {AMU_ASSIGNMENTS.map((task) => {
            const isSelected = task.id === activeTask.id;
            const alreadySubmitted = submissions.some((s) => s.assignmentId === task.id);
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => {
                  setSelectedAssignmentId(task.id);
                  setFeedback(null);
                }}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-teal-600 bg-teal-50/70 dark:border-teal-500 dark:bg-teal-950/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                    {task.courseCode} · {task.maxPoints} pts
                  </p>
                  {alreadySubmitted && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Submitted
                    </span>
                  )}
                </div>
                <p className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {task.title}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Due {task.dueDate}
                </p>
              </button>
            );
          })}
        </section>

        {/* Mobile & Desktop Upload Form */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeTask.courseCode} · {activeTask.courseTitle}
            </p>
            <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {activeTask.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {activeTask.instructions}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept={activeTask.allowedTypes}
              className="hidden"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-800 transition-colors hover:border-teal-600 hover:bg-teal-50/50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:border-teal-500"
              >
                <FileUp className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>Choose File (PDF, DOCX, ZIP)</span>
              </button>

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-800 transition-colors hover:border-teal-600 hover:bg-teal-50/50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:border-teal-500"
              >
                <Camera className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>Scan with Mobile Camera</span>
              </button>
            </div>

            {selectedFile && (
              <div className="flex items-center justify-between rounded-lg border border-teal-200 bg-teal-50/60 px-3.5 py-2.5 text-xs dark:border-teal-900/60 dark:bg-teal-950/30">
                <div className="flex min-w-0 items-center gap-2">
                  <Paperclip className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                  <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                    {selectedFile.name}
                  </span>
                </div>
                <span className="shrink-0 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {formatBytes(selectedFile.size)}
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="assignment-notes"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Submission Notes for Instructor (Optional)
              </label>
              <textarea
                id="assignment-notes"
                rows={3}
                maxLength={600}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Include group member names or lab section remarks..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            {feedback && (
              <p
                role="status"
                className="rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-900 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-200"
              >
                {feedback}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !selectedFile}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              <FileUp className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Uploading Assignment...' : 'Submit Assignment'}</span>
            </button>
          </form>

          {/* Submitted History */}
          {submissions.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Recent Submissions ({submissions.length})
              </h4>
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {submissions.map((sub) => (
                  <div key={sub.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {sub.courseCode} · {sub.fileName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {sub.status} · <span className="font-mono tabular-nums">{formatBytes(sub.fileSizeBytes)}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadStoredFile(sub.id, sub.fileName, sub.notes)}
                      aria-label={`Download ${sub.fileName}`}
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
