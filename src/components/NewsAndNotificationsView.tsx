import React, { useState } from 'react';
import { Bell, Check, Newspaper, Send, X } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { AMU_NEWS, type CampusName } from '../data/amuData';

export const CampusNewsView: React.FC = () => {
  const { effectiveOffline } = usePortal();
  const [campusFilter, setCampusFilter] = useState<'All' | CampusName>('All');

  const items = AMU_NEWS.filter((n) => campusFilter === 'All' || n.campus === campusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Arba Minch University Official Bulletins ·{' '}
            {effectiveOffline ? 'Reading Cached Announcements' : 'Live Campus Feed'}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Campus News Feed
          </h2>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(['All', 'Main Campus', 'Abaya Campus', 'Nech Sar Campus'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCampusFilter(c)}
              className={`min-h-[36px] whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
                campusFilter === c
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <Newspaper className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
            No recent bulletins for {campusFilter}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {items.map((article) => (
            <article
              key={article.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              {article.imageUrl && (
                <img
                  src={article.imageUrl}
                  alt={article.title}
                  referrerPolicy="no-referrer"
                  className="h-48 w-full object-cover"
                />
              )}
              <div className="p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {article.campus} · {article.category} · {article.publishedAt}
                </p>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {article.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {article.summary}
                </p>
                <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Issued by {article.author}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export const NotificationsDrawer: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const {
    notifications,
    pushPermission,
    enablePushNotifications,
    sendTestPushNotification,
    markNotificationRead,
  } = usePortal();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Academic Push Notifications"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Academic Alerts &amp; Push Feed
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Push Status: <strong className="font-mono">{pushPermission}</strong>
            </p>
            <div className="flex gap-2">
              {pushPermission !== 'granted' && (
                <button
                  type="button"
                  onClick={() => void enablePushNotifications()}
                  className="min-h-[36px] rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Enable Alerts
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  void sendTestPushNotification(
                    'Academic Calendar Update',
                    'Assignment deadline reminder: Lab 4 due Dec 11 at 23:59.',
                    'Deadline',
                  )
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Send className="h-3 w-3" aria-hidden="true" />
                <span>Test Push</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5 dark:divide-slate-800">
          {notifications.map((n) => (
            <div key={n.id} className="py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {n.category} · {new Date(n.createdAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {!n.read ? ' · Unread' : ''}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {n.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {n.body}
                  </p>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => void markNotificationRead(n.id)}
                    aria-label="Mark notification as read"
                    className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-slate-200 text-teal-700 hover:bg-teal-50 dark:border-slate-700 dark:text-teal-400"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
