import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  FileUp,
  FolderOpen,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Moon,
  Newspaper,
  RefreshCw,
  Settings,
  Sun,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { AMU_DEPARTMENTS } from '../data/amuData';
import { AcademicAssistantDrawer } from './AcademicAssistant';
import { AmuUniversityLogo } from './AmuUniversityLogo';
import { AssignmentsUploadView } from './AssignmentsUploadView';
import { MaterialsFoldersView } from './MaterialsFoldersView';
import { CampusNewsView, NotificationsDrawer } from './NewsAndNotificationsView';
import { OverviewDashboard, type PortalTab } from './OverviewDashboard';
import { ProfileSettingsView } from './ProfileSettingsView';
import { PWAInstallButton } from './PWAInstallButton';
import { GradesView, ScheduleView } from './ScheduleAndGradesView';

const NAV_ITEMS: { id: PortalTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Home', icon: LayoutDashboard },
  { id: 'schedules', label: 'Schedules', icon: Calendar },
  { id: 'grades', label: 'Grades', icon: BookOpen },
  { id: 'folders', label: 'Notes & Exams', icon: FolderOpen },
  { id: 'assignments', label: 'Upload Work', icon: FileUp },
  { id: 'news', label: 'Campus News', icon: Newspaper },
  { id: 'settings', label: 'Profile & Settings', icon: Settings },
];

export const PortalShell: React.FC = () => {
  const {
    profile,
    selectedDepartmentId,
    setSelectedDepartmentId,
    effectiveOffline,
    toggleSimulatedOffline,
    notifications,
    syncStatus,
    syncNow,
    updateProfileSettings,
    liveAnnouncement,
  } = usePortal();

  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantPrompt, setAssistantPrompt] = useState<string | null>(null);

  const openAssistant = (prompt?: string) => {
    setAssistantPrompt(prompt ?? null);
    setAssistantOpen(true);
    setMobileMenuOpen(false);
  };

  const activeDept = AMU_DEPARTMENTS.find((d) => d.id === selectedDepartmentId) ?? AMU_DEPARTMENTS[0];
  const unreadCount = notifications.filter((n) => !n.read).length;
  const isDark = profile.themeMode === 'dark';

  const handleSelectTab = (tab: PortalTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleSelectDepartment = (deptId: string) => {
    setSelectedDepartmentId(deptId);
    setMobileMenuOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center gap-3 px-2 pt-1">
          <AmuUniversityLogo className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Arba Minch Univ.
            </p>
            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
              Student Academic Portal
            </p>
          </div>
        </div>

        <nav aria-label="Primary Portal Sections" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3 text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-teal-700 text-white dark:bg-teal-600'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => openAssistant()}
            className="flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3 text-left text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950/40"
          >
            <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Academic AI Assistant</span>
          </button>
        </nav>

        <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="px-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            University Departments
          </p>
          <div className="mt-2 space-y-1">
            {AMU_DEPARTMENTS.map((dept) => {
              const selected = dept.id === selectedDepartmentId;
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => handleSelectDepartment(dept.id)}
                  className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-xs transition-colors ${
                    selected
                      ? 'bg-slate-100 font-semibold text-teal-800 dark:bg-slate-800 dark:text-teal-300'
                      : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span className="truncate">{dept.shortName}</span>
                  <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">
                    {dept.campus.replace(' Campus', '')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
        <button
          type="button"
          onClick={toggleSimulatedOffline}
          className="flex min-h-[40px] w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
        >
          <span className="flex items-center gap-2">
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{effectiveOffline ? 'Offline Cache Active' : 'Offline Travel Mode'}</span>
          </span>
          <span className="font-mono text-[11px] text-teal-700 dark:text-teal-400">
            {effectiveOffline ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#main-portal-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
          <div className="sticky top-0 max-h-screen overflow-y-auto">
            <SidebarContent />
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Department and Portal Navigation"
          >
            <div
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 h-full w-72 overflow-y-auto bg-white dark:bg-slate-900">
              <div className="flex items-center justify-end p-2">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-600 dark:text-slate-300"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <SidebarContent />
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Compact Top Header (<= 48px mobile height to preserve 15% sticky cap) */}
          <header className="sticky top-0 z-30 flex h-12 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:h-14 sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open department navigation"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <p className="truncate text-xs font-semibold text-slate-900 sm:text-sm dark:text-slate-100">
                {activeDept.shortName} · {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <PWAInstallButton compact />

              <button
                type="button"
                onClick={() => void syncNow()}
                aria-label="Refresh portal data"
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:px-3 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  className={`h-4 w-4 sm:h-3.5 sm:w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                type="button"
                onClick={() => updateProfileSettings({ themeMode: isDark ? 'light' : 'dark' })}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
              </button>

              <button
                type="button"
                onClick={() => openAssistant()}
                aria-label="Open AMU Academic AI Assistant"
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Ask AI</span>
              </button>

              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label={`Open academic alerts (${unreadCount} unread)`}
                className="relative inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-700 px-1 font-mono text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </header>

          {effectiveOffline && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-6 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <span className="flex items-center gap-2 font-medium">
                <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Offline Mode — Viewing cached schedules, grades, folders, and recent announcements.
              </span>
              <button
                type="button"
                onClick={toggleSimulatedOffline}
                className="shrink-0 font-semibold underline"
              >
                Reconnect
              </button>
            </div>
          )}

          <main
            id="main-portal-content"
            className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:pb-12"
          >
            {activeTab === 'overview' && (
              <OverviewDashboard onNavigate={setActiveTab} onOpenAssistant={openAssistant} />
            )}
            {activeTab === 'schedules' && <ScheduleView />}
            {activeTab === 'grades' && <GradesView />}
            {activeTab === 'folders' && <MaterialsFoldersView />}
            {activeTab === 'assignments' && <AssignmentsUploadView />}
            {activeTab === 'news' && <CampusNewsView />}
            {activeTab === 'settings' && <ProfileSettingsView />}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Tab Bar (56px height + safe area = compact thumb-zone nav) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-5 items-center border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        {(
          [
            { id: 'overview', label: 'Home', icon: LayoutDashboard },
            { id: 'schedules', label: 'Schedule', icon: Calendar },
            { id: 'folders', label: 'Folders', icon: FolderOpen },
            { id: 'assignments', label: 'Upload', icon: FileUp },
            { id: 'settings', label: 'Profile', icon: User },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectTab(tab.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                active
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <NotificationsDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
      <AcademicAssistantDrawer
        open={assistantOpen}
        initialPrompt={assistantPrompt}
        onClearInitialPrompt={() => setAssistantPrompt(null)}
        onClose={() => setAssistantOpen(false)}
      />
    </div>
  );
};
