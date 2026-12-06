import React, { useEffect, useState } from 'react';
import {
  Building2,
  Camera,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  Lock,
  Moon,
  Phone,
  RefreshCw,
  Sun,
  Trash2,
  User,
  UserPlus,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { AMU_DEPARTMENTS, AMU_STUDENT_AVATAR } from '../data/amuData';
import { vaultGet, vaultSet } from '../lib/offlineVault';
import { AmuUniversityLogo } from './AmuUniversityLogo';

const LOGIN_BACKGROUND_IMAGE = '/assets/aistudio/images__3___1__6f2b55de.jpeg';

async function resizeProfileImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 256;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

type GateMode = 'register' | 'login';
type RegistrationCampus = 'Main Campus' | 'Abaya Campus' | 'Kuflo Campus';

const REGISTRATION_CAMPUSES: readonly RegistrationCampus[] = [
  'Main Campus',
  'Abaya Campus',
  'Kuflo Campus',
];

export const VerificationGate: React.FC = () => {
  const {
    registeredPhone,
    profile,
    updateProfileSettings,
    registerStudentAccount,
    loginWithPhoneAndPassword,
  } = usePortal();

  const [mode, setMode] = useState<GateMode>(() => (registeredPhone ? 'login' : 'register'));

  // Registration questions state
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [campus, setCampus] = useState<RegistrationCampus>('Main Campus');

  // Login state (phone number pre-filled from registration)
  const [loginPhone, setLoginPhone] = useState(registeredPhone);
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  const hasSavedProfile = Boolean(registeredPhone || (profile.uid && profile.uid !== 'local_student'));
  const departmentName =
    AMU_DEPARTMENTS.find((d) => d.id === profile.departmentId)?.name || 'Freshman (Common Courses)';

  useEffect(() => {
    let active = true;
    setAvatarLoadFailed(false);
    if (!profile.uid || profile.uid === 'local_student') {
      setProfilePhoto(null);
      return;
    }
    vaultGet<string>(`student_profile_photo_${profile.uid}`).then((savedPhoto) => {
      if (active) {
        setProfilePhoto(savedPhoto);
      }
    });
    return () => {
      active = false;
    };
  }, [profile.uid]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file for your profile photo.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Profile photo must be smaller than 10 MB.');
      return;
    }
    setErrorMsg(null);
    try {
      const resized = await resizeProfileImage(file);
      setProfilePhoto(resized);
      setAvatarLoadFailed(false);
      await vaultSet(`student_profile_photo_${profile.uid || 'local_student'}`, resized);
    } catch {
      setErrorMsg('Could not save the selected profile photo.');
    }
  };

  const handleRemovePhoto = async () => {
    setProfilePhoto(null);
    setAvatarLoadFailed(false);
    await vaultSet(`student_profile_photo_${profile.uid || 'local_student'}`, null);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await fetch('/api/health');
    } catch {
      // Ignore offline check error
    } finally {
      setTimeout(() => setRefreshing(false), 300);
    }
  };

  useEffect(() => {
    if (registeredPhone && !loginPhone) {
      setLoginPhone(registeredPhone);
    }
  }, [registeredPhone, loginPhone]);

  const isDark = profile.themeMode === 'dark';

  const switchMode = (nextMode: GateMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    if (nextMode === 'login' && !loginPhone && (regPhone.trim() || registeredPhone)) {
      setLoginPhone(regPhone.trim() || registeredPhone);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await registerStudentAccount({
      firstName: firstName.trim(),
      secondName: secondName.trim(),
      studentId: studentId.trim(),
      phone: regPhone.trim(),
      password: regPassword,
      campus,
    });

    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not complete registration.');
      return;
    }

    const savedPhone = res.phone || regPhone.trim();
    setLoginPhone(savedPhone);
    setRegPassword('');
    setLoginPassword('');
    setSuccessMsg('Registration complete. Your phone number is filled in below — enter your password to log in.');
    setMode('login');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await loginWithPhoneAndPassword(loginPhone.trim(), loginPassword);
    setBusy(false);
    setLoginPassword('');

    if (!res.ok) {
      setErrorMsg(res.error || 'Log in failed. Please check your phone number and password.');
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Login Page Background Image */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <img
          src={LOGIN_BACKGROUND_IMAGE}
          alt=""
          className="h-full w-full object-cover object-center opacity-25 dark:opacity-15"
        />
        <div className="absolute inset-0 bg-white/70 backdrop-blur-[2px] dark:bg-slate-950/80" />
      </div>

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
        <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
          Arba Minch University
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            aria-label="Refresh page"
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white/95 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 sm:px-3 dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-4 w-4 sm:h-3.5 sm:w-3.5 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => updateProfileSettings({ themeMode: isDark ? 'light' : 'dark' })}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-6 pb-12 pt-2 lg:grid-cols-12">
        {/* Left: AMU Identity & Background */}
        <section className="relative hidden flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-10 lg:col-span-6 lg:flex lg:min-h-[640px] dark:border-slate-800 dark:bg-slate-900">
          <img
            src={LOGIN_BACKGROUND_IMAGE}
            alt="Arba Minch University background emblem"
            className="absolute inset-0 h-full w-full object-contain object-center p-8 opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

          <div className="relative z-10">
            <AmuUniversityLogo className="h-20 w-20" />
          </div>

          <div className="relative z-10">
            <p className="text-xs font-medium text-teal-300">
              Main Campus · Abaya Campus · Kuflo Campus
            </p>
            <h1 className="mt-2 max-w-lg font-display text-3xl font-bold leading-tight text-white [text-wrap:balance] sm:text-4xl">
              Arba Minch University Student Portal
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-200">
              Register with your student details or log in with your registered phone number and password to access your academic schedules, grades, course folders, and assignments.
            </p>
          </div>
        </section>

        {/* Right: Register & Log In Two-Option Gate */}
        <section className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white/95 p-6 backdrop-blur-sm sm:p-8 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
            <AmuUniversityLogo className="h-14 w-14 shrink-0 lg:hidden" />
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl dark:text-slate-100">
                Arba Minch University Home
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Choose Register to create your student account or Log In to open the portal.
              </p>
            </div>
          </div>

          {/* Two Options: Register | Log In */}
          <div
            role="tablist"
            aria-label="Account access options"
            className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`min-h-[44px] whitespace-nowrap rounded-lg px-4 text-xs font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`min-h-[44px] whitespace-nowrap rounded-lg px-4 text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Log In
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mt-4 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-900 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-200"
            >
              {successMsg}
            </div>
          )}

          {mode === 'register' ? (
            <form onSubmit={handleRegister} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-first-name"
                    className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    1. What is your first name?
                  </label>
                  <input
                    id="reg-first-name"
                    type="text"
                    required
                    maxLength={50}
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Enter first name"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-second-name"
                    className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    2. What is your second name?
                  </label>
                  <input
                    id="reg-second-name"
                    type="text"
                    required
                    maxLength={50}
                    autoComplete="family-name"
                    value={secondName}
                    onChange={(e) => setSecondName(e.target.value)}
                    placeholder="Enter second name"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-student-id"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  3. What is your ID number?
                </label>
                <input
                  id="reg-student-id"
                  type="text"
                  required
                  maxLength={40}
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g. AMU/NSR/1402/15"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  4. What is your phone number?
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  maxLength={24}
                  autoComplete="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="e.g. +251 91 234 5678"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 font-mono text-sm tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  5. Create your password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="reg-password"
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    maxLength={128}
                    autoComplete="new-password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((v) => !v)}
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    {showRegPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <p
                  id="reg-campus-label"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  6. Which campus are you in?
                </p>
                <div
                  role="radiogroup"
                  aria-labelledby="reg-campus-label"
                  className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3"
                >
                  {REGISTRATION_CAMPUSES.map((item) => {
                    const selected = campus === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setCampus(item)}
                        className={`min-h-[44px] whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-teal-700 bg-teal-50 text-teal-900 dark:border-teal-500 dark:bg-teal-950/50 dark:text-teal-200'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>{busy ? 'Saving Registration...' : 'Register'}</span>
              </button>
            </form>
          ) : (
            <div className="mt-5 space-y-5">
              {/* Student Profile Card on Log In Page */}
              {hasSavedProfile ? (
                <section
                  aria-label="Student Profile"
                  className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-950/80"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="relative shrink-0">
                        {profilePhoto || (!avatarLoadFailed && AMU_STUDENT_AVATAR) ? (
                          <img
                            src={profilePhoto || AMU_STUDENT_AVATAR}
                            alt={`${profile.displayName} profile`}
                            onError={() => setAvatarLoadFailed(true)}
                            className="h-14 w-14 rounded-full border-2 border-teal-600/30 object-cover dark:border-teal-500/40"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-teal-600/30 bg-teal-50 font-display text-base font-bold text-teal-800 dark:border-teal-500/40 dark:bg-teal-950/60 dark:text-teal-200">
                            {profile.displayName
                              .split(' ')
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((part) => part[0]?.toUpperCase() || '')
                              .join('') || 'AM'}
                          </div>
                        )}
                        <label
                          htmlFor="login-profile-photo"
                          title="Change profile photo"
                          className="absolute -bottom-1 -right-1 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white bg-teal-700 text-white shadow-sm transition-colors hover:bg-teal-800 dark:border-slate-900 dark:bg-teal-600"
                        >
                          <Camera className="h-3 w-3" aria-hidden="true" />
                          <span className="sr-only">Upload profile photo</span>
                          <input
                            id="login-profile-photo"
                            type="file"
                            accept="image/*"
                            onChange={(e) => void handlePhotoUpload(e)}
                            className="sr-only"
                          />
                        </label>
                      </div>

                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                          Student Profile
                        </p>
                        <h3 className="truncate font-display text-base font-bold text-slate-900 dark:text-slate-100">
                          {profile.displayName}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                          <IdCard className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                          <span className="truncate">{profile.studentId}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {profilePhoto && (
                        <button
                          type="button"
                          onClick={() => void handleRemovePhoto()}
                          aria-label="Remove custom profile photo"
                          className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:text-red-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className="min-h-[34px] whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Switch
                      </button>
                    </div>
                  </div>

                  <div className="mt-3.5 grid grid-cols-1 gap-2 border-t border-slate-200/80 pt-3 text-xs sm:grid-cols-2 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="truncate">{profile.campus}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <GraduationCap className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="truncate">{departmentName}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums text-slate-700 sm:col-span-2 dark:text-slate-300">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span>{registeredPhone || loginPhone || 'Phone required below'}</span>
                      <span className="ml-auto font-sans text-[11px] text-slate-500 dark:text-slate-400">
                        {profile.academicYear} · {profile.semester}
                      </span>
                    </div>
                  </div>
                </section>
              ) : (
                <section
                  aria-label="Student Profile"
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/90 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950/80"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                      <User className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Student Profile
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No student profile saved on this device yet.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-teal-700/30 bg-teal-50 px-3 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 dark:border-teal-500/40 dark:bg-teal-950/50 dark:text-teal-200 dark:hover:bg-teal-900/60"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Create Profile</span>
                  </button>
                </section>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-phone"
                    className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Phone number
                  </label>
                  <input
                    id="login-phone"
                    type="tel"
                    required
                    maxLength={24}
                    autoComplete="tel"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    placeholder="Enter the phone number from Register"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 font-mono text-sm tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      maxLength={128}
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((v) => !v)}
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      {showLoginPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>{busy ? 'Logging In...' : 'Log In'}</span>
                </button>

                <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                  Portal features are available after logging in with your registered phone number and password.
                </p>
              </form>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
