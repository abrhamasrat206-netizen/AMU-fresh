import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  Bell,
  CheckCircle2,
  Cloud,
  Fingerprint,
  Info,
  Laptop,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import { usePortal, type StudentProfile, type TextScale, type ThemeMode } from '../context/PortalContext';
import { AMU_DEPARTMENTS, AMU_STUDENT_AVATAR, type CampusName } from '../data/amuData';
import { vaultGet } from '../lib/offlineVault';

export const ProfileSettingsView: React.FC = () => {
  const {
    profile,
    verification,
    savedDeviceRecovery,
    biometricCredential,
    pushPermission,
    syncStatus,
    lastSyncedAt,
    pendingSyncCount,
    effectiveOffline,
    simulatedOffline,
    toggleSimulatedOffline,
    updateProfileSettings,
    enrollBiometrics,
    disableBiometrics,
    enablePushNotifications,
    sendTestPushNotification,
    forgetDeviceRecovery,
    signOutPortal,
    syncNow,
  } = usePortal();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [studentId, setStudentId] = useState(profile.studentId);
  const [departmentId, setDepartmentId] = useState(profile.departmentId);
  const [campus, setCampus] = useState<CampusName>(profile.campus);
  const [academicYear, setAcademicYear] = useState(profile.academicYear);
  const [semester, setSemester] = useState<StudentProfile['semester']>(profile.semester);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [bioNotice, setBioNotice] = useState<string | null>(null);
  const [customPhoto, setCustomPhoto] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!profile.uid) return;
    vaultGet<string>(`student_profile_photo_${profile.uid}`).then((saved) => {
      if (active) setCustomPhoto(saved);
    });
    return () => {
      active = false;
    };
  }, [profile.uid]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfileSettings({
      displayName: displayName.trim() || profile.displayName,
      studentId: studentId.trim() || profile.studentId,
      departmentId,
      campus,
      academicYear,
      semester,
    });
    setSaveNotice('Profile and cloud preferences saved.');
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const handleEnrollBio = async () => {
    setBioNotice(null);
    const res = await enrollBiometrics();
    if (res.ok && res.record) {
      setBioNotice(`Enrolled: ${res.record.label}`);
    } else {
      setBioNotice(res.error || 'Could not enroll biometric login.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Personalized Student Profile, Theme, Recovery &amp; Portal Information
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Profile &amp; Settings
          </h2>
        </div>

        <button
          type="button"
          onClick={signOutPortal}
          className="inline-flex min-h-[42px] items-center gap-2 self-start whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Lock / Sign Out</span>
        </button>
      </div>

      {/* Personalized Student Profile Card */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-4">
            <img
              src={customPhoto || AMU_STUDENT_AVATAR}
              alt={`${profile.displayName} profile portrait`}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full border border-slate-200 object-cover dark:border-slate-700"
            />
            <div className="min-w-0">
              <h3 className="truncate font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                {profile.displayName}
              </h3>
              <p className="font-mono text-xs tabular-nums text-teal-700 dark:text-teal-400">
                {profile.studentId}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                {AMU_DEPARTMENTS.find((d) => d.id === profile.departmentId)?.name}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-xs dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Email Verification</span>
              <span className="inline-flex items-center gap-1 font-medium text-slate-900 dark:text-slate-100">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                {verification.email || 'Verified Session'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Device Saved Mobile</span>
              <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                {savedDeviceRecovery?.phone || verification.phone || 'Not linked'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Cloud Sync Status</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {syncStatus === 'synced'
                  ? 'Synced across devices'
                  : syncStatus === 'syncing'
                    ? 'Syncing...'
                    : effectiveOffline
                      ? 'Offline Travel Mode'
                      : 'Local Vault Active'}
              </span>
            </div>
            {lastSyncedAt && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">Last Synced</span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {new Date(lastSyncedAt).toLocaleTimeString()}
                </span>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void syncNow()}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sync Cloud ({pendingSyncCount} queued)</span>
            </button>
            <button
              type="button"
              onClick={toggleSimulatedOffline}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{simulatedOffline ? 'Go Online' : 'Offline Travel'}</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <UserCheck className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Academic Profile Details
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="prof-name">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="prof-id">
                AMU Student ID
              </label>
              <input
                id="prof-id"
                type="text"
                maxLength={40}
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="prof-dept">
                Home Department
              </label>
              <select
                id="prof-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {AMU_DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="prof-campus">
                Campus
              </label>
              <select
                id="prof-campus"
                value={campus}
                onChange={(e) => setCampus(e.target.value as CampusName)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {(['Main Campus', 'Abaya Campus', 'Kuflo Campus', 'Chamo Campus', 'Kulfo Campus', 'Nech Sar Campus', 'Sawla Campus'] as const).map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ),
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="prof-year">
                Academic Year
              </label>
              <input
                id="prof-year"
                type="text"
                maxLength={20}
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="prof-sem">
                Active Semester
              </label>
              <select
                id="prof-sem"
                value={semester}
                onChange={(e) => setSemester(e.target.value as StudentProfile['semester'])}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="Semester I">Semester I</option>
                <option value="Semester II">Semester II</option>
                <option value="Summer">Summer</option>
              </select>
            </div>
          </div>

          {saveNotice && (
            <p className="text-xs font-medium text-teal-700 dark:text-teal-400">{saveNotice}</p>
          )}

          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
          >
            Save Profile &amp; Sync
          </button>
        </form>
      </section>

      {/* Theme, Accessibility, Security, and Portal Info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Theme & Nighttime Dark Mode */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <Moon className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Display Theme &amp; Night Readability
            </h3>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Choose Dark Mode for low-glare reading during late-night library study sessions, or match your device system setting automatically.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'System', icon: Laptop },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = profile.themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateProfileSettings({ themeMode: opt.id as ThemeMode })}
                  className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-500 dark:bg-teal-950/40 dark:text-teal-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Accessibility Preferences */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <Accessibility className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Accessibility &amp; Readability
            </h3>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Text Size Scale
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'default', label: 'Standard' },
                    { id: 'lg', label: 'Large' },
                    { id: 'xl', label: 'Extra Large' },
                  ] as const
                ).map((scale) => (
                  <button
                    key={scale.id}
                    type="button"
                    onClick={() => updateProfileSettings({ textScale: scale.id as TextScale })}
                    className={`min-h-[42px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      profile.textScale === scale.id
                        ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-500 dark:bg-teal-950/40 dark:text-teal-200'
                        : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {scale.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 text-xs font-medium text-slate-700 dark:text-slate-200">
              <span>Reduce Motion &amp; Animations</span>
              <input
                type="checkbox"
                checked={profile.reduceMotion}
                onChange={(e) => updateProfileSettings({ reduceMotion: e.target.checked })}
                className="h-4 w-4 accent-teal-700"
              />
            </label>
          </div>
        </section>

        {/* Biometric Authentication & Device Phone Recovery */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <ShieldCheck className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Biometric Login &amp; Device Recovery
            </h3>
          </div>

          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Biometric Credential
                </span>
                <Fingerprint className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {biometricCredential
                  ? `${biometricCredential.label} · Enrolled`
                  : 'Not yet enrolled on this device.'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleEnrollBio}
                  className="min-h-[40px] rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  {biometricCredential ? 'Re-enroll Biometric Key' : 'Enable Biometric Login'}
                </button>
                {biometricCredential && (
                  <button
                    type="button"
                    onClick={disableBiometrics}
                    className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    Disable
                  </button>
                )}
              </div>
              {bioNotice && (
                <p className="mt-2 text-xs font-medium text-teal-700 dark:text-teal-400">{bioNotice}</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Saved Phone Verification on Device
                </span>
                <Smartphone className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              </div>
              <p className="mt-1 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                {savedDeviceRecovery
                  ? `${savedDeviceRecovery.phone} · Recovery ID: ${savedDeviceRecovery.deviceRecoveryId.slice(0, 14)}…`
                  : 'No phone recovery saved locally.'}
              </p>
              {savedDeviceRecovery && (
                <button
                  type="button"
                  onClick={forgetDeviceRecovery}
                  className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-slate-700 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove Saved Device Phone</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Push Notifications & About Portal Info */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <Bell className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Push Notifications
              </h3>
            </div>
            <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
              Permission status: <strong className="font-mono">{pushPermission}</strong>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void enablePushNotifications()}
                className="min-h-[40px] rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Enable Browser Push Alerts
              </button>
              <button
                type="button"
                onClick={() =>
                  void sendTestPushNotification(
                    'AMU Schedule Reminder',
                    'Math1011 Lecture begins in 30 minutes at Main Hall B-104.',
                    'Schedule',
                  )
                }
                className="min-h-[40px] rounded-lg border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Send Test Push Alert
              </button>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                About Arba Minch University Portal
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Built for Arba Minch University students across Main, Abaya, Chamo, Kulfo, Nech Sar, and Sawla campuses. Includes verified email &amp; mobile recovery, cloud synchronization, offline PWA travel caching, biometric lock, folder-organized study materials, and mobile camera assignment uploads.
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Theme &amp; Accessibility Settings sync automatically across your signed-in devices.</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
