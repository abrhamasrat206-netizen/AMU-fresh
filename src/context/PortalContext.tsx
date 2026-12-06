import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AMU_ASSIGNMENTS,
  AMU_DEPARTMENTS,
  AMU_GRADES,
  AMU_NEWS,
  AMU_SCHEDULES,
  STARTER_FOLDERS,
  STARTER_MATERIALS,
  type CampusName,
} from '../data/amuData';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import {
  enrollBiometricLogin,
  getSavedBiometricCredential,
  removeBiometricCredential,
  verifyBiometricLogin,
  type BiometricCredentialRecord,
} from '../lib/biometrics';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirestoreUnavailableError,
  OperationType,
} from '../lib/firebase';
import {
  dispatchDevicePushNotification,
  getNotificationPermissionState,
  requestAcademicPushPermission,
} from '../lib/notifications';
import {
  clearDeviceRecovery,
  clearSyncQueue,
  deleteFileBlob,
  getFileBlob,
  getSyncQueue,
  loadDeviceRecovery,
  queueSyncMutation,
  saveDeviceRecovery,
  saveFileBlob,
  vaultGet,
  vaultSet,
  type DeviceRecoveryRecord,
} from '../lib/offlineVault';

export type ThemeMode = 'light' | 'dark' | 'system';
export type TextScale = 'default' | 'lg' | 'xl';

export interface StudentProfile {
  uid: string;
  displayName: string;
  studentId: string;
  departmentId: string;
  campus: CampusName;
  academicYear: string;
  semester: 'Semester I' | 'Semester II' | 'Summer';
  themeMode: ThemeMode;
  textScale: TextScale;
  reduceMotion: boolean;
  highContrast: boolean;
  pushEnabled: boolean;
  biometricEnabled: boolean;
}

export interface VerificationState {
  email: string;
  emailVerified: boolean;
  phone: string;
  phoneVerified: boolean;
  deviceRecoveryId: string;
  savedOnDevice: boolean;
}

export interface FolderItem {
  id: string;
  uid: string;
  name: string;
  category: 'Lecture Notes' | 'Past Exams' | 'Lab Manuals' | 'Course Materials' | 'Custom';
  departmentId: string;
  courseCode: string;
  updatedAtIso: string;
}

export interface StudyMaterialItem {
  id: string;
  uid: string;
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
  updatedAtIso: string;
}

export interface SubmissionItem {
  id: string;
  uid: string;
  assignmentId: string;
  courseCode: string;
  courseTitle: string;
  departmentId: string;
  title: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  status: 'Submitted' | 'Graded';
  notes: string;
  updatedAtIso: string;
}

export interface NotificationItem {
  id: string;
  uid: string;
  title: string;
  body: string;
  category: 'Schedule' | 'Grade' | 'Deadline' | 'Campus';
  departmentId: string;
  read: boolean;
  createdAtIso: string;
}

interface PortalContextValue {
  authReady: boolean;
  authToken: string | null;
  registeredPhone: string;
  firebaseUser: User | null;
  isGateUnlocked: boolean;
  isOfflineSession: boolean;
  networkOnline: boolean;
  simulatedOffline: boolean;
  effectiveOffline: boolean;
  toggleSimulatedOffline: () => void;
  profile: StudentProfile;
  verification: VerificationState;
  savedDeviceRecovery: DeviceRecoveryRecord | null;
  biometricCredential: BiometricCredentialRecord | null;
  pushPermission: NotificationPermission | 'unsupported';
  folders: FolderItem[];
  materials: StudyMaterialItem[];
  submissions: SubmissionItem[];
  notifications: NotificationItem[];
  selectedDepartmentId: string;
  setSelectedDepartmentId: (deptId: string) => void;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline';
  lastSyncedAt: string | null;
  pendingSyncCount: number;
  liveAnnouncement: string;
  announce: (msg: string) => void;
  registerStudentAccount: (input: {
    firstName: string;
    secondName: string;
    studentId: string;
    phone: string;
    password: string;
    campus: 'Main Campus' | 'Abaya Campus' | 'Kuflo Campus';
  }) => Promise<{ ok: boolean; phone?: string; error?: string }>;
  loginWithPhoneAndPassword: (
    phone: string,
    password: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  signInWithGoogleAccount: () => Promise<{ ok: boolean; error?: string }>;
  completeEmailVerificationLocal: (email: string) => Promise<void>;
  completePhoneVerification: (phone: string, recoveryId: string, saveToDevice: boolean) => Promise<void>;
  unlockWithSavedDeviceRecovery: (requireBiometric: boolean) => Promise<{ ok: boolean; error?: string }>;
  enterOfflineCachedSession: () => Promise<boolean>;
  signOutPortal: () => Promise<void>;
  forgetDeviceRecovery: () => Promise<void>;
  updateProfileSettings: (patch: Partial<StudentProfile>) => Promise<void>;
  enrollBiometrics: () => Promise<{ ok: boolean; record?: BiometricCredentialRecord; error?: string }>;
  disableBiometrics: () => Promise<void>;
  enablePushNotifications: () => Promise<NotificationPermission | 'unsupported'>;
  sendTestPushNotification: (title: string, body: string, category: NotificationItem['category']) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  createFolder: (input: {
    name: string;
    category: FolderItem['category'];
    departmentId: string;
    courseCode: string;
  }) => Promise<void>;
  addStudyMaterial: (input: {
    folderId: string;
    title: string;
    courseCode: string;
    departmentId: string;
    notes: string;
    file?: File | null;
  }) => Promise<void>;
  toggleMaterialStar: (materialId: string) => Promise<void>;
  toggleMaterialOfflineCache: (materialId: string) => Promise<void>;
  moveMaterialToFolder: (materialId: string, targetFolderId: string) => Promise<void>;
  deleteMaterial: (materialId: string) => Promise<void>;
  submitAssignment: (input: {
    assignmentId: string;
    courseCode: string;
    courseTitle: string;
    departmentId: string;
    title: string;
    notes: string;
    file: File;
  }) => Promise<void>;
  downloadStoredFile: (blobId: string, fallbackName: string, fallbackNotes?: string) => Promise<void>;
  syncNow: () => Promise<void>;
}

const DEFAULT_PROFILE: StudentProfile = {
  uid: 'local_student',
  displayName: 'Abrham Asrat',
  studentId: 'AMU/NSR/1402/15',
  departmentId: 'freshman',
  campus: 'Main Campus',
  academicYear: 'Year I',
  semester: 'Semester I',
  themeMode: 'light',
  textScale: 'default',
  reduceMotion: false,
  highContrast: false,
  pushEnabled: false,
  biometricEnabled: false,
};

const DEFAULT_VERIFICATION: VerificationState = {
  email: '',
  emailVerified: false,
  phone: '',
  phoneVerified: false,
  deviceRecoveryId: '',
  savedOnDevice: true,
};

const PortalContext = createContext<PortalContextValue | null>(null);

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || `id_${Date.now()}`;
}

function campusToDepartmentId(campus: CampusName): string {
  if (campus === 'Abaya Campus') return 'natural-sciences';
  if (campus === 'Kuflo Campus' || campus === 'Kulfo Campus') return 'agricultural-sci';
  if (campus === 'Chamo Campus') return 'business-econ';
  if (campus === 'Nech Sar Campus') return 'medicine-hs';
  return 'freshman';
}

function toFirestoreCampus(campus: CampusName): CampusName {
  return campus === 'Kuflo Campus' ? 'Kulfo Campus' : campus;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function buildStarterFolders(uid: string): FolderItem[] {
  const now = new Date().toISOString();
  return STARTER_FOLDERS.map((f) => ({
    ...f,
    uid,
    updatedAtIso: now,
  }));
}

function buildStarterMaterials(uid: string): StudyMaterialItem[] {
  const now = new Date().toISOString();
  return STARTER_MATERIALS.map((m) => ({
    ...m,
    uid,
    updatedAtIso: now,
  }));
}

function buildStarterNotifications(uid: string): NotificationItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'notif_exam_timetable',
      uid,
      title: 'Final Exam Timetable Released',
      body: 'Main Campus & Chamo Campus final examination rooms are now cached for offline viewing.',
      category: 'Schedule',
      departmentId: 'freshman',
      read: false,
      createdAtIso: now,
    },
    {
      id: 'notif_grade_math1011',
      uid,
      title: 'Math1011 Grade Posted (A)',
      body: 'General & Applied Mathematics final assessment results are now visible in Grades.',
      category: 'Grade',
      departmentId: 'freshman',
      read: false,
      createdAtIso: now,
    },
    {
      id: 'notif_deadline_lab4',
      uid,
      title: 'Phys1011 Lab 4 Submission Window Open',
      body: 'Submit your Projectile Motion & Conservation Worksheet via mobile or desktop before Dec 11.',
      category: 'Deadline',
      departmentId: 'freshman',
      read: true,
      createdAtIso: now,
    },
  ];
}

export const PortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const networkOnline = useOnlineStatus();
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const effectiveOffline = !networkOnline || simulatedOffline;

  const [authReady, setAuthReady] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [registeredPhone, setRegisteredPhone] = useState<string>('');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isOfflineSession, setIsOfflineSession] = useState(false);
  const [sessionUnlocked, setSessionUnlocked] = useState(false);

  const [profile, setProfile] = useState<StudentProfile>(DEFAULT_PROFILE);
  const [verification, setVerification] = useState<VerificationState>(DEFAULT_VERIFICATION);
  const [savedDeviceRecovery, setSavedDeviceRecovery] = useState<DeviceRecoveryRecord | null>(null);
  const [biometricCredential, setBiometricCredential] = useState<BiometricCredentialRecord | null>(null);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>('default');

  const [folders, setFolders] = useState<FolderItem[]>(() => buildStarterFolders('local_student'));
  const [materials, setMaterials] = useState<StudyMaterialItem[]>(() => buildStarterMaterials('local_student'));
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => buildStarterNotifications('local_student'));
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>('freshman');

  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'offline'>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const announce = useCallback((msg: string) => {
    setLiveAnnouncement(msg);
  }, []);

  // Apply Theme & Accessibility CSS classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const shouldDark =
      profile.themeMode === 'dark' || (profile.themeMode === 'system' && prefersDark);
    root.classList.toggle('dark', shouldDark);
    root.classList.toggle('reduce-motion', profile.reduceMotion);
    root.classList.toggle('high-contrast', profile.highContrast);
    root.classList.remove('text-scale-lg', 'text-scale-xl');
    if (profile.textScale === 'lg') root.classList.add('text-scale-lg');
    if (profile.textScale === 'xl') root.classList.add('text-scale-xl');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', shouldDark ? '#0F172A' : '#0F766E');
    }
  }, [profile.themeMode, profile.reduceMotion, profile.highContrast, profile.textScale]);

  // Cache static AMU datasets in IndexedDB for guaranteed offline travel access
  useEffect(() => {
    void vaultSet('amu_cached_schedules', AMU_SCHEDULES);
    void vaultSet('amu_cached_grades', AMU_GRADES);
    void vaultSet('amu_cached_news', AMU_NEWS);
    void vaultSet('amu_cached_assignments', AMU_ASSIGNMENTS);
    void vaultSet('amu_cached_departments', AMU_DEPARTMENTS);
  }, []);

  // Load device recovery, biometrics, cached workspace, and push permission on mount
  useEffect(() => {
    let active = true;
    async function hydrateLocal() {
      const [rec, bio, perm, savedPhone, cachedProf, cachedVer, cachedFolders, cachedMats, cachedSubs, cachedNotifs, queue] =
        await Promise.all([
          loadDeviceRecovery(),
          getSavedBiometricCredential(),
          getNotificationPermissionState(),
          vaultGet<string>('registered_phone'),
          vaultGet<StudentProfile>('cached_profile'),
          vaultGet<VerificationState>('cached_verification'),
          vaultGet<FolderItem[]>('cached_folders'),
          vaultGet<StudyMaterialItem[]>('cached_materials'),
          vaultGet<SubmissionItem[]>('cached_submissions'),
          vaultGet<NotificationItem[]>('cached_notifications'),
          getSyncQueue(),
        ]);

      if (!active) return;
      setSavedDeviceRecovery(rec);
      setBiometricCredential(bio);
      setPushPermission(perm);
      setPendingSyncCount(queue.length);
      if (savedPhone) {
        setRegisteredPhone(savedPhone);
      } else if (rec?.phone) {
        setRegisteredPhone(rec.phone);
      }

      if (cachedProf) {
        const migratedProf =
          cachedProf.departmentId === 'computing-se'
            ? { ...cachedProf, departmentId: 'freshman' }
            : cachedProf;
        setProfile(migratedProf);
        setSelectedDepartmentId(migratedProf.departmentId);
      }
      if (cachedVer) setVerification(cachedVer);
      if (cachedFolders && cachedFolders.length > 0) setFolders(cachedFolders);
      if (cachedMats && cachedMats.length > 0) setMaterials(cachedMats);
      if (cachedSubs) setSubmissions(cachedSubs);
      if (cachedNotifs && cachedNotifs.length > 0) setNotifications(cachedNotifs);
    }
    void hydrateLocal();
    return () => {
      active = false;
    };
  }, []);

  const cacheWorkspaceLocally = useCallback(
    async (data: {
      profile?: StudentProfile;
      verification?: VerificationState;
      folders?: FolderItem[];
      materials?: StudyMaterialItem[];
      submissions?: SubmissionItem[];
      notifications?: NotificationItem[];
    }) => {
      if (data.profile) await vaultSet('cached_profile', data.profile);
      if (data.verification) await vaultSet('cached_verification', data.verification);
      if (data.folders) await vaultSet('cached_folders', data.folders);
      if (data.materials) await vaultSet('cached_materials', data.materials);
      if (data.submissions) await vaultSet('cached_submissions', data.submissions);
      if (data.notifications) await vaultSet('cached_notifications', data.notifications);
    },
    [],
  );

  // Fetch & bootstrap Firestore user data when signed in with Firebase
  const loadCloudDataForUser = useCallback(
    async (user: User) => {
      if (effectiveOffline) {
        setSyncStatus('offline');
        return;
      }

      setSyncStatus('syncing');
      const uid = user.uid;
      try {
        const userRef = doc(db, 'users', uid);
        let userSnap;
        try {
          userSnap = await getDoc(userRef);
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
            return;
          }
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        }

        let resolvedProfile: StudentProfile;
        if (userSnap.exists()) {
          const d = userSnap.data();
          resolvedProfile = {
            uid,
            displayName: String(d.displayName || user.displayName || 'AMU Student'),
            studentId: String(d.studentId || 'AMU/NSR/1402/15'),
            departmentId: String(
              d.departmentId === 'computing-se' || !d.departmentId ? 'freshman' : d.departmentId,
            ),
            campus: (d.campus as CampusName) || 'Main Campus',
            academicYear: String(d.academicYear || 'Year III'),
            semester: (d.semester as StudentProfile['semester']) || 'Semester I',
            themeMode: (d.themeMode as ThemeMode) || 'light',
            textScale: (d.textScale as TextScale) || 'default',
            reduceMotion: Boolean(d.reduceMotion),
            highContrast: Boolean(d.highContrast),
            pushEnabled: Boolean(d.pushEnabled),
            biometricEnabled: Boolean(d.biometricEnabled),
          };
        } else {
          const cachedRec = await loadDeviceRecovery();
          resolvedProfile = {
            ...DEFAULT_PROFILE,
            uid,
            displayName: (user.displayName || cachedRec?.displayName || 'AMU Student').slice(0, 100),
            studentId: cachedRec?.studentId || DEFAULT_PROFILE.studentId,
            departmentId: cachedRec?.departmentId || DEFAULT_PROFILE.departmentId,
          };
          try {
            await setDoc(userRef, {
              ...resolvedProfile,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            if (isFirestoreUnavailableError(err)) {
              setSyncStatus('offline');
              return;
            }
            handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
          }
        }
        setProfile(resolvedProfile);
        setSelectedDepartmentId(resolvedProfile.departmentId);

        // Load isolated private verification doc
        const privPath = `users/${uid}/private/verification`;
        let privSnap;
        try {
          privSnap = await getDoc(doc(db, 'users', uid, 'private', 'verification'));
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
            return;
          }
          handleFirestoreError(err, OperationType.GET, privPath);
        }

        const localRec = await loadDeviceRecovery();
        let resolvedVer: VerificationState = {
          email: user.email || localRec?.email || '',
          emailVerified: Boolean(user.emailVerified),
          phone: localRec?.phone || '',
          phoneVerified: Boolean(localRec?.phoneVerified),
          deviceRecoveryId: localRec?.deviceRecoveryId || `amu_dev_${uid.slice(0, 12)}`,
          savedOnDevice: true,
        };

        if (privSnap.exists()) {
          const p = privSnap.data();
          resolvedVer = {
            email: String(p.email || user.email || ''),
            emailVerified: Boolean(p.emailVerified),
            phone: String(p.phone || ''),
            phoneVerified: Boolean(p.phoneVerified),
            deviceRecoveryId: String(p.deviceRecoveryId || resolvedVer.deviceRecoveryId),
            savedOnDevice: true,
          };
          if (resolvedVer.phoneVerified && resolvedVer.phone) {
            const recRecord: DeviceRecoveryRecord = {
              uid,
              email: resolvedVer.email,
              emailVerified: resolvedVer.emailVerified,
              phone: resolvedVer.phone,
              phoneVerified: true,
              deviceRecoveryId: resolvedVer.deviceRecoveryId,
              displayName: resolvedProfile.displayName,
              studentId: resolvedProfile.studentId,
              departmentId: resolvedProfile.departmentId,
              savedAt: new Date().toISOString(),
            };
            await saveDeviceRecovery(recRecord);
            setSavedDeviceRecovery(recRecord);
          }
        }
        setVerification(resolvedVer);

        // Load folders (seed once if user has none)
        const foldersPath = `users/${uid}/folders`;
        let folderSnaps;
        try {
          folderSnaps = await getDocs(
            query(collection(db, foldersPath), where('uid', '==', uid), limit(50)),
          );
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
            return;
          }
          handleFirestoreError(err, OperationType.LIST, foldersPath);
        }

        let loadedFolders: FolderItem[] = [];
        let loadedMaterials: StudyMaterialItem[] = [];
        let loadedNotifications: NotificationItem[] = [];

        if (folderSnaps.empty) {
          const starterF = buildStarterFolders(uid);
          const starterM = buildStarterMaterials(uid);
          const starterN = buildStarterNotifications(uid);

          const batch = writeBatch(db);
          for (const f of starterF) {
            batch.set(doc(db, foldersPath, f.id), {
              uid,
              name: f.name,
              category: f.category,
              departmentId: f.departmentId,
              courseCode: f.courseCode,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          for (const m of starterM) {
            batch.set(doc(db, `users/${uid}/materials`, m.id), {
              uid,
              folderId: m.folderId,
              title: m.title,
              courseCode: m.courseCode,
              departmentId: m.departmentId,
              fileName: m.fileName,
              fileType: m.fileType,
              fileSizeBytes: m.fileSizeBytes,
              notes: m.notes,
              starred: m.starred,
              cachedOffline: m.cachedOffline,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          for (const n of starterN) {
            batch.set(doc(db, `users/${uid}/notifications`, n.id), {
              uid,
              title: n.title,
              body: n.body,
              category: n.category,
              departmentId: n.departmentId,
              read: n.read,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          try {
            await batch.commit();
          } catch (err) {
            if (isFirestoreUnavailableError(err)) {
              setSyncStatus('offline');
              return;
            }
            handleFirestoreError(err, OperationType.WRITE, `users/${uid}/starter_seed`);
          }
          loadedFolders = starterF;
          loadedMaterials = starterM;
          loadedNotifications = starterN;
        } else {
          loadedFolders = folderSnaps.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              uid,
              name: String(data.name),
              category: data.category as FolderItem['category'],
              departmentId: String(data.departmentId),
              courseCode: String(data.courseCode),
              updatedAtIso: new Date().toISOString(),
            };
          });

          const matsPath = `users/${uid}/materials`;
          const notifsPath = `users/${uid}/notifications`;
          let matSnaps;
          let notifSnaps;
          try {
            [matSnaps, notifSnaps] = await Promise.all([
              getDocs(query(collection(db, matsPath), where('uid', '==', uid), limit(100))),
              getDocs(
                query(
                  collection(db, notifsPath),
                  where('uid', '==', uid),
                  orderBy('createdAt', 'desc'),
                  limit(40),
                ),
              ),
            ]);
          } catch (err) {
            if (isFirestoreUnavailableError(err)) {
              setSyncStatus('offline');
              return;
            }
            handleFirestoreError(err, OperationType.LIST, matsPath);
          }

          loadedMaterials = matSnaps.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              uid,
              folderId: String(data.folderId),
              title: String(data.title),
              courseCode: String(data.courseCode),
              departmentId: String(data.departmentId),
              fileName: String(data.fileName),
              fileType: String(data.fileType),
              fileSizeBytes: Number(data.fileSizeBytes || 0),
              notes: String(data.notes || ''),
              starred: Boolean(data.starred),
              cachedOffline: Boolean(data.cachedOffline),
              updatedAtIso: new Date().toISOString(),
            };
          });

          loadedNotifications = notifSnaps.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              uid,
              title: String(data.title),
              body: String(data.body),
              category: data.category as NotificationItem['category'],
              departmentId: String(data.departmentId),
              read: Boolean(data.read),
              createdAtIso: new Date().toISOString(),
            };
          });
        }

        // Load submissions
        const subsPath = `users/${uid}/submissions`;
        let subSnaps;
        try {
          subSnaps = await getDocs(query(collection(db, subsPath), where('uid', '==', uid), limit(60)));
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
            return;
          }
          handleFirestoreError(err, OperationType.LIST, subsPath);
        }
        const loadedSubmissions: SubmissionItem[] = subSnaps.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            uid,
            assignmentId: String(data.assignmentId),
            courseCode: String(data.courseCode),
            courseTitle: String(data.courseTitle),
            departmentId: String(data.departmentId),
            title: String(data.title),
            fileName: String(data.fileName),
            fileType: String(data.fileType),
            fileSizeBytes: Number(data.fileSizeBytes || 0),
            status: (data.status as 'Submitted' | 'Graded') || 'Submitted',
            notes: String(data.notes || ''),
            updatedAtIso: new Date().toISOString(),
          };
        });

        setFolders(loadedFolders);
        setMaterials(loadedMaterials);
        setSubmissions(loadedSubmissions);
        setNotifications(loadedNotifications);

        await cacheWorkspaceLocally({
          profile: resolvedProfile,
          verification: resolvedVer,
          folders: loadedFolders,
          materials: loadedMaterials,
          submissions: loadedSubmissions,
          notifications: loadedNotifications,
        });

        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        console.error('Cloud load error:', err);
        setSyncStatus(effectiveOffline ? 'offline' : 'idle');
      }
    },
    [cacheWorkspaceLocally, effectiveOffline],
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user && user.emailVerified) {
        void loadCloudDataForUser(user);
      }
    });
    return () => unsub();
  }, [loadCloudDataForUser]);

  // Refresh portal datasets & flush queued offline mutations when connectivity is restored
  const syncNow = useCallback(async () => {
    if (effectiveOffline) {
      setSyncStatus('offline');
      announce('Offline mode active. Showing locally cached data.');
      return;
    }

    setSyncStatus('syncing');

    if (authToken) {
      try {
        const resp = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (resp.ok) {
          const data = (await resp.json()) as {
            student?: {
              id: string;
              firstName: string;
              secondName: string;
              studentId: string;
              phone: string;
              campus: CampusName;
            };
          };
          if (data.student) {
            const refreshedProfile: StudentProfile = {
              ...profile,
              uid: data.student.id,
              displayName: `${data.student.firstName} ${data.student.secondName}`.trim(),
              studentId: data.student.studentId,
              campus: data.student.campus,
            };
            setProfile(refreshedProfile);
            await vaultSet('cached_profile', refreshedProfile);
          }
        }
      } catch {
        // Keep existing cached profile if transient network issue
      }
    }

    await Promise.all([
      vaultSet('amu_cached_schedules', AMU_SCHEDULES),
      vaultSet('amu_cached_grades', AMU_GRADES),
      vaultSet('amu_cached_news', AMU_NEWS),
      vaultSet('amu_cached_assignments', AMU_ASSIGNMENTS),
      vaultSet('amu_cached_departments', AMU_DEPARTMENTS),
    ]);

    const uid = firebaseUser?.uid;
    if (uid && firebaseUser?.emailVerified) {
      const queue = await getSyncQueue();
      let hadOfflineFailure = false;
      for (const item of queue) {
        try {
          if (item.collection === 'profile') {
            await updateDoc(doc(db, 'users', uid), {
              ...item.payload,
              updatedAt: serverTimestamp(),
            });
          } else if (item.action === 'delete') {
            await deleteDoc(doc(db, `users/${uid}/${item.collection}`, item.docId));
          } else {
            await setDoc(
              doc(db, `users/${uid}/${item.collection}`, item.docId),
              {
                ...item.payload,
                uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              },
              { merge: true },
            );
          }
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            hadOfflineFailure = true;
            break;
          }
          console.error('Queued sync error:', err);
        }
      }
      if (hadOfflineFailure) {
        setSyncStatus('offline');
        announce('Cloud sync unavailable right now. Local data refreshed.');
        return;
      }
      await clearSyncQueue();
      setPendingSyncCount(0);
      await loadCloudDataForUser(firebaseUser);
    }

    setSyncStatus('synced');
    setLastSyncedAt(new Date().toISOString());
    announce('Portal data refreshed.');
  }, [announce, authToken, effectiveOffline, firebaseUser, loadCloudDataForUser, profile]);

  useEffect(() => {
    if (!effectiveOffline && firebaseUser && pendingSyncCount > 0) {
      void syncNow();
    } else if (effectiveOffline) {
      setSyncStatus('offline');
    }
  }, [effectiveOffline, firebaseUser, pendingSyncCount, syncNow]);

  const signInWithGoogleAccount = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      setVerification((prev) => ({
        ...prev,
        email: user.email || prev.email,
        emailVerified: Boolean(user.emailVerified),
      }));
      announce('Academic email verified via Google sign-in.');
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      return { ok: false, error: msg };
    }
  }, [announce]);

  const completeEmailVerificationLocal = useCallback(
    async (email: string) => {
      const nextVer: VerificationState = {
        ...verification,
        email,
        emailVerified: true,
      };
      setVerification(nextVer);
      await cacheWorkspaceLocally({ verification: nextVer });
      announce(`Email ${email} verified.`);
    },
    [announce, cacheWorkspaceLocally, verification],
  );

  const completePhoneVerification = useCallback(
    async (phone: string, recoveryId: string, saveToDevice: boolean) => {
      const uid = firebaseUser?.uid || profile.uid;
      const nextVer: VerificationState = {
        email: firebaseUser?.email || verification.email || 'student@amu.edu.et',
        emailVerified: true,
        phone,
        phoneVerified: true,
        deviceRecoveryId: recoveryId,
        savedOnDevice: saveToDevice,
      };
      setVerification(nextVer);
      setSessionUnlocked(true);
      await cacheWorkspaceLocally({ verification: nextVer, profile });

      if (saveToDevice) {
        const recRecord: DeviceRecoveryRecord = {
          uid,
          email: nextVer.email,
          emailVerified: true,
          phone,
          phoneVerified: true,
          deviceRecoveryId: recoveryId,
          displayName: profile.displayName,
          studentId: profile.studentId,
          departmentId: profile.departmentId,
          savedAt: new Date().toISOString(),
        };
        await saveDeviceRecovery(recRecord);
        setSavedDeviceRecovery(recRecord);
      }

      if (firebaseUser && firebaseUser.emailVerified && !effectiveOffline) {
        const privPath = `users/${firebaseUser.uid}/private/verification`;
        try {
          const existingSnap = await getDoc(doc(db, 'users', firebaseUser.uid, 'private', 'verification'));
          if (existingSnap.exists()) {
            await updateDoc(doc(db, 'users', firebaseUser.uid, 'private', 'verification'), {
              email: nextVer.email,
              emailVerified: true,
              phone,
              phoneVerified: true,
              deviceRecoveryId: recoveryId,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'users', firebaseUser.uid, 'private', 'verification'), {
              uid: firebaseUser.uid,
              email: nextVer.email,
              emailVerified: true,
              phone,
              phoneVerified: true,
              deviceRecoveryId: recoveryId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          setLastSyncedAt(new Date().toISOString());
          setSyncStatus('synced');
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
          } else {
            handleFirestoreError(err, OperationType.WRITE, privPath);
          }
        }
      }
      announce('Mobile number verified and saved for secure recovery.');
    },
    [announce, cacheWorkspaceLocally, effectiveOffline, firebaseUser, profile, verification.email],
  );

  const unlockWithSavedDeviceRecovery = useCallback(
    async (requireBiometric: boolean) => {
      const rec = savedDeviceRecovery || (await loadDeviceRecovery());
      if (!rec || !rec.phoneVerified) {
        return { ok: false, error: 'No verified phone recovery record found on this device.' };
      }

      if (requireBiometric) {
        const bioRes = await verifyBiometricLogin();
        if (!bioRes.verified) {
          return { ok: false, error: bioRes.error || 'Biometric verification failed.' };
        }
      }

      const nextVer: VerificationState = {
        email: firebaseUser?.email || rec.email,
        emailVerified: true,
        phone: rec.phone,
        phoneVerified: true,
        deviceRecoveryId: rec.deviceRecoveryId,
        savedOnDevice: true,
      };
      setVerification(nextVer);
      setSessionUnlocked(true);
      setIsOfflineSession(!firebaseUser);
      await cacheWorkspaceLocally({ verification: nextVer });
      announce('Portal unlocked using saved device verification.');
      return { ok: true };
    },
    [announce, cacheWorkspaceLocally, firebaseUser, savedDeviceRecovery],
  );

  const registerStudentAccount = useCallback(
    async (input: {
      firstName: string;
      secondName: string;
      studentId: string;
      phone: string;
      password: string;
      campus: 'Main Campus' | 'Abaya Campus' | 'Kuflo Campus';
    }) => {
      try {
        const resp = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = (await resp.json()) as {
          ok?: boolean;
          error?: string;
          student?: {
            id: string;
            firstName: string;
            secondName: string;
            studentId: string;
            phone: string;
            campus: 'Main Campus' | 'Abaya Campus' | 'Kuflo Campus';
          };
        };
        if (!resp.ok || !data.student) {
          return { ok: false, error: data.error || 'Could not complete registration.' };
        }

        const nextPhone = data.student.phone;
        setRegisteredPhone(nextPhone);
        await vaultSet('registered_phone', nextPhone);

        const nextProfile: StudentProfile = {
          ...profile,
          uid: data.student.id,
          displayName: `${data.student.firstName} ${data.student.secondName}`.trim(),
          studentId: data.student.studentId,
          campus: data.student.campus,
          departmentId: campusToDepartmentId(data.student.campus),
        };
        setProfile(nextProfile);
        setSelectedDepartmentId(nextProfile.departmentId);
        await cacheWorkspaceLocally({ profile: nextProfile });

        announce('Registration saved. Please log in with your phone number and password.');
        return { ok: true, phone: nextPhone };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to reach the registration service.',
        };
      }
    },
    [announce, cacheWorkspaceLocally, profile],
  );

  const loginWithPhoneAndPassword = useCallback(
    async (phone: string, password: string) => {
      try {
        const resp = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, password }),
        });
        const data = (await resp.json()) as {
          ok?: boolean;
          token?: string;
          error?: string;
          student?: {
            id: string;
            firstName: string;
            secondName: string;
            studentId: string;
            phone: string;
            campus: 'Main Campus' | 'Abaya Campus' | 'Kuflo Campus';
          };
        };
        if (!resp.ok || !data.token || !data.student) {
          return { ok: false, error: data.error || 'Invalid phone number or password.' };
        }

        const nextProfile: StudentProfile = {
          ...profile,
          uid: data.student.id,
          displayName: `${data.student.firstName} ${data.student.secondName}`.trim(),
          studentId: data.student.studentId,
          campus: data.student.campus,
          departmentId: campusToDepartmentId(data.student.campus),
        };
        const nextVer: VerificationState = {
          ...verification,
          phone: data.student.phone,
          phoneVerified: true,
        };

        setAuthToken(data.token);
        setRegisteredPhone(data.student.phone);
        await vaultSet('registered_phone', data.student.phone);
        setProfile(nextProfile);
        setSelectedDepartmentId(nextProfile.departmentId);
        setVerification(nextVer);
        setSessionUnlocked(true);
        setIsOfflineSession(false);
        await cacheWorkspaceLocally({ profile: nextProfile, verification: nextVer });

        announce(`Welcome, ${nextProfile.displayName}. Portal unlocked.`);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to reach the login service.',
        };
      }
    },
    [announce, cacheWorkspaceLocally, profile, verification],
  );

  const signOutPortal = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore if local session
    }
    setAuthToken(null);
    setSessionUnlocked(false);
    setIsOfflineSession(false);
    setVerification((prev) => ({
      ...prev,
      emailVerified: false,
      phoneVerified: false,
    }));
    announce('Signed out of Arba Minch University Portal.');
  }, [announce]);

  const forgetDeviceRecovery = useCallback(async () => {
    await clearDeviceRecovery();
    setSavedDeviceRecovery(null);
    announce('Saved device phone verification removed from this device.');
  }, [announce]);

  const updateProfileSettings = useCallback(
    async (patch: Partial<StudentProfile>) => {
      const next: StudentProfile = { ...profile, ...patch };
      setProfile(next);
      if (patch.departmentId) {
        setSelectedDepartmentId(patch.departmentId);
      }
      await cacheWorkspaceLocally({ profile: next });

      if (savedDeviceRecovery) {
        const updatedRec: DeviceRecoveryRecord = {
          ...savedDeviceRecovery,
          displayName: next.displayName,
          studentId: next.studentId,
          departmentId: next.departmentId,
        };
        await saveDeviceRecovery(updatedRec);
        setSavedDeviceRecovery(updatedRec);
      }

      if (firebaseUser && firebaseUser.emailVerified && !effectiveOffline) {
        const path = `users/${firebaseUser.uid}`;
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            displayName: next.displayName,
            studentId: next.studentId,
            departmentId: next.departmentId,
            campus: toFirestoreCampus(next.campus),
            academicYear: next.academicYear,
            semester: next.semester,
            themeMode: next.themeMode,
            textScale: next.textScale,
            reduceMotion: next.reduceMotion,
            highContrast: next.highContrast,
            pushEnabled: next.pushEnabled,
            biometricEnabled: next.biometricEnabled,
            updatedAt: serverTimestamp(),
          });
          setSyncStatus('synced');
          setLastSyncedAt(new Date().toISOString());
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
            await queueSyncMutation({
              id: `prof_${Date.now()}`,
              collection: 'profile',
              action: 'upsert',
              docId: firebaseUser.uid,
              payload: patch as Record<string, unknown>,
              queuedAt: new Date().toISOString(),
            });
            setPendingSyncCount((await getSyncQueue()).length);
          } else {
            handleFirestoreError(err, OperationType.UPDATE, path);
          }
        }
      } else if (firebaseUser) {
        await queueSyncMutation({
          id: `prof_${Date.now()}`,
          collection: 'profile',
          action: 'upsert',
          docId: firebaseUser.uid,
          payload: patch as Record<string, unknown>,
          queuedAt: new Date().toISOString(),
        });
        const q = await getSyncQueue();
        setPendingSyncCount(q.length);
      }
    },
    [cacheWorkspaceLocally, effectiveOffline, firebaseUser, profile, savedDeviceRecovery],
  );

  const enrollBiometrics = useCallback(async () => {
    try {
      const record = await enrollBiometricLogin(
        firebaseUser?.uid || profile.uid,
        profile.displayName,
      );
      setBiometricCredential(record);
      await updateProfileSettings({ biometricEnabled: true });
      announce('Biometric authentication enabled for this device.');
      return { ok: true, record };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to enroll biometrics.';
      return { ok: false, error: msg };
    }
  }, [announce, firebaseUser?.uid, profile.displayName, profile.uid, updateProfileSettings]);

  const disableBiometrics = useCallback(async () => {
    await removeBiometricCredential();
    setBiometricCredential(null);
    await updateProfileSettings({ biometricEnabled: false });
    announce('Biometric authentication disabled.');
  }, [announce, updateProfileSettings]);

  const enablePushNotifications = useCallback(async () => {
    const perm = await requestAcademicPushPermission();
    setPushPermission(perm);
    if (perm === 'granted') {
      await updateProfileSettings({ pushEnabled: true });
      await dispatchDevicePushNotification(
        'AMU Academic Alerts Enabled',
        'You will receive push updates for grade releases, room changes, and deadlines.',
      );
      announce('Academic push notifications enabled.');
    }
    return perm;
  }, [announce, updateProfileSettings]);

  const sendTestPushNotification = useCallback(
    async (title: string, body: string, category: NotificationItem['category']) => {
      const uid = firebaseUser?.uid || profile.uid;
      const id = sanitizeId(`notif_${Date.now()}`);
      const item: NotificationItem = {
        id,
        uid,
        title: title.slice(0, 120),
        body: body.slice(0, 400),
        category,
        departmentId: selectedDepartmentId,
        read: false,
        createdAtIso: new Date().toISOString(),
      };
      const next = [item, ...notifications];
      setNotifications(next);
      await cacheWorkspaceLocally({ notifications: next });
      await dispatchDevicePushNotification(item.title, item.body);

      if (firebaseUser && firebaseUser.emailVerified && !effectiveOffline) {
        const path = `users/${firebaseUser.uid}/notifications/${id}`;
        try {
          await setDoc(doc(db, `users/${firebaseUser.uid}/notifications`, id), {
            uid: firebaseUser.uid,
            title: item.title,
            body: item.body,
            category: item.category,
            departmentId: item.departmentId,
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setLastSyncedAt(new Date().toISOString());
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
          } else {
            handleFirestoreError(err, OperationType.CREATE, path);
          }
        }
      }
      announce(`New notification: ${item.title}`);
    },
    [
      announce,
      cacheWorkspaceLocally,
      effectiveOffline,
      firebaseUser,
      notifications,
      profile.uid,
      selectedDepartmentId,
    ],
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      const next = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      setNotifications(next);
      await cacheWorkspaceLocally({ notifications: next });

      if (firebaseUser && firebaseUser.emailVerified && !effectiveOffline) {
        const path = `users/${firebaseUser.uid}/notifications/${id}`;
        try {
          await updateDoc(doc(db, `users/${firebaseUser.uid}/notifications`, id), {
            read: true,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Notification might be local starter or offline
        }
      }
    },
    [cacheWorkspaceLocally, effectiveOffline, firebaseUser, notifications],
  );

  const createFolder = useCallback(
    async (input: {
      name: string;
      category: FolderItem['category'];
      departmentId: string;
      courseCode: string;
    }) => {
      const uid = firebaseUser?.uid || profile.uid;
      const id = sanitizeId(`fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const folder: FolderItem = {
        id,
        uid,
        name: input.name.trim().slice(0, 80),
        category: input.category,
        departmentId: sanitizeId(input.departmentId),
        courseCode: input.courseCode.trim().slice(0, 20) || 'GEN101',
        updatedAtIso: new Date().toISOString(),
      };
      const next = [folder, ...folders];
      setFolders(next);
      await cacheWorkspaceLocally({ folders: next });

      const payload = {
        uid,
        name: folder.name,
        category: folder.category,
        departmentId: folder.departmentId,
        courseCode: folder.courseCode,
      };

      if (firebaseUser && firebaseUser.emailVerified && !effectiveOffline) {
        const path = `users/${firebaseUser.uid}/folders/${id}`;
        try {
          await setDoc(doc(db, `users/${firebaseUser.uid}/folders`, id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setLastSyncedAt(new Date().toISOString());
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
            await queueSyncMutation({
              id: `q_${id}`,
              collection: 'folders',
              action: 'upsert',
              docId: id,
              payload,
              queuedAt: new Date().toISOString(),
            });
            setPendingSyncCount((await getSyncQueue()).length);
          } else {
            handleFirestoreError(err, OperationType.CREATE, path);
          }
        }
      } else if (firebaseUser) {
        await queueSyncMutation({
          id: `q_${id}`,
          collection: 'folders',
          action: 'upsert',
          docId: id,
          payload,
          queuedAt: new Date().toISOString(),
        });
        setPendingSyncCount((await getSyncQueue()).length);
      }
      announce(`Folder "${folder.name}" created.`);
    },
    [announce, cacheWorkspaceLocally, effectiveOffline, firebaseUser, folders, profile.uid],
  );

  const addStudyMaterial = useCallback(
    async (input: {
      folderId: string;
      title: string;
      courseCode: string;
      departmentId: string;
      notes: string;
      file?: File | null;
    }) => {
      const uid = firebaseUser?.uid || profile.uid;
      const id = sanitizeId(`mat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const file = input.file;

      if (file) {
        const dataUrl = await readFileAsDataUrl(file);
        await saveFileBlob({
          id,
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size,
          dataUrl,
          savedAt: new Date().toISOString(),
        });
      }

      const item: StudyMaterialItem = {
        id,
        uid,
        folderId: input.folderId,
        title: input.title.trim().slice(0, 120),
        courseCode: input.courseCode.trim().slice(0, 20) || 'GEN101',
        departmentId: sanitizeId(input.departmentId),
        fileName: (file?.name || `${input.title.trim().replace(/\s+/g, '_')}.txt`).slice(0, 140),
        fileType: (file?.type || 'text/plain').slice(0, 80),
        fileSizeBytes: Math.min(file?.size ?? input.notes.length, 52428800),
        notes: input.notes.trim().slice(0, 1000),
        starred: false,
        cachedOffline: true,
        updatedAtIso: new Date().toISOString(),
      };

      const next = [item, ...materials];
      setMaterials(next);
      await cacheWorkspaceLocally({ materials: next });

      const payload = {
        uid,
        folderId: item.folderId,
        title: item.title,
        courseCode: item.courseCode,
        departmentId: item.departmentId,
        fileName: item.fileName,
        fileType: item.fileType,
        fileSizeBytes: item.fileSizeBytes,
        notes: item.notes,
        starred: item.starred,
        cachedOffline: item.cachedOffline,
      };

      if (firebaseUser && firebaseUser.emailVerified && !effectiveOffline) {
        const path = `users/${firebaseUser.uid}/materials/${id}`;
        try {
          await setDoc(doc(db, `users/${firebaseUser.uid}/materials`, id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setLastSyncedAt(new Date().toISOString());
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
            await queueSyncMutation({
              id: `q_${id}`,
              collection: 'materials',
              action: 'upsert',
              docId: id,
              payload,
              queuedAt: new Date().toISOString(),
            });
            setPendingSyncCount((await getSyncQueue()).length);
          } else {
            handleFirestoreError(err, OperationType.CREATE, path);
          }
        }
      } else if (firebaseUser) {
        await queueSyncMutation({
          id: `q_${id}`,
          collection: 'materials',
          action: 'upsert',
          docId: id,
          payload,
          queuedAt: new Date().toISOString(),
        });
        setPendingSyncCount((await getSyncQueue()).length);
      }
      announce(`Saved "${item.title}" to folder.`);
    },
    [announce, cacheWorkspaceLocally, effectiveOffline, firebaseUser, materials, profile.uid],
  );

  const toggleMaterialStar = useCallback(
    async (materialId: string) => {
      const target = materials.find((m) => m.id === materialId);
      if (!target) return;
      const nextStar = !target.starred;
      const next = materials.map((m) => (m.id === materialId ? { ...m, starred: nextStar } : m));
      setMaterials(next);
      await cacheWorkspaceLocally({ materials: next });

      if (firebaseUser && firebaseUser.emailVerified && !effectiveOffline) {
        try {
          await updateDoc(doc(db, `users/${firebaseUser.uid}/materials`, materialId), {
            starred: nextStar,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
          } else {
            handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}/materials/${materialId}`);
          }
        }
      }
    },
    [cacheWorkspaceLocally, effectiveOffline, firebaseUser, materials],
  );

  const toggleMaterialOfflineCache = useCallback(
    async (materialId: string) => {
      const target = materials.find((m) => m.id === materialId);
      if (!target) return;
      const nextCached = !target.cachedOffline;
      const next = materials.map((m) =>
        m.id === materialId ? { ...m, cachedOffline: nextCached } : m,
      );
      setMaterials(next);
      await cacheWorkspaceLocally({ materials: next });

      if (firebaseUser && firebaseUser.emailVerified && !effectiveOffline) {
        try {
          await updateDoc(doc(db, `users/${firebaseUser.uid}/materials`, materialId), {
            cachedOffline: nextCached,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
          } else {
            handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}/materials/${materialId}`);
          }
        }
      }
    },
    [cacheWorkspaceLocally, effectiveOffline, firebaseUser, materials],
  );

  const moveMaterialToFolder = useCallback(
    async (materialId: string, targetFolderId: string) => {
      const next = materials.map((m) =>
        m.id === materialId ? { ...m, folderId: targetFolderId } : m,
      );
      setMaterials(next);
      await cacheWorkspaceLocally({ materials: next });

      if (firebaseUser && firebaseUser.emailVerified && !effectiveOffline) {
        try {
          await updateDoc(doc(db, `users/${firebaseUser.uid}/materials`, materialId), {
            folderId: targetFolderId,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
          } else {
            handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}/materials/${materialId}`);
          }
        }
      }
    },
    [cacheWorkspaceLocally, effectiveOffline, firebaseUser, materials],
  );

  const deleteMaterial = useCallback(
    async (materialId: string) => {
      const next = materials.filter((m) => m.id !== materialId);
      setMaterials(next);
      await cacheWorkspaceLocally({ materials: next });
      await deleteFileBlob(materialId);

      if (firebaseUser && firebaseUser.emailVerified && !effectiveOffline) {
        try {
          await deleteDoc(doc(db, `users/${firebaseUser.uid}/materials`, materialId));
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
          } else {
            handleFirestoreError(err, OperationType.DELETE, `users/${firebaseUser.uid}/materials/${materialId}`);
          }
        }
      }
      announce('Study material removed.');
    },
    [announce, cacheWorkspaceLocally, effectiveOffline, firebaseUser, materials],
  );

  const submitAssignment = useCallback(
    async (input: {
      assignmentId: string;
      courseCode: string;
      courseTitle: string;
      departmentId: string;
      title: string;
      notes: string;
      file: File;
    }) => {
      const uid = firebaseUser?.uid || profile.uid;
      const id = sanitizeId(`sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const dataUrl = await readFileAsDataUrl(input.file);
      await saveFileBlob({
        id,
        name: input.file.name,
        type: input.file.type || 'application/octet-stream',
        size: input.file.size,
        dataUrl,
        savedAt: new Date().toISOString(),
      });

      const sub: SubmissionItem = {
        id,
        uid,
        assignmentId: sanitizeId(input.assignmentId),
        courseCode: input.courseCode.slice(0, 20),
        courseTitle: input.courseTitle.slice(0, 120),
        departmentId: sanitizeId(input.departmentId),
        title: input.title.slice(0, 140),
        fileName: input.file.name.slice(0, 140),
        fileType: (input.file.type || 'application/octet-stream').slice(0, 80),
        fileSizeBytes: Math.min(input.file.size, 52428800),
        status: 'Submitted',
        notes: input.notes.trim().slice(0, 600),
        updatedAtIso: new Date().toISOString(),
      };

      const next = [sub, ...submissions];
      setSubmissions(next);
      await cacheWorkspaceLocally({ submissions: next });

      const payload = {
        uid,
        assignmentId: sub.assignmentId,
        courseCode: sub.courseCode,
        courseTitle: sub.courseTitle,
        departmentId: sub.departmentId,
        title: sub.title,
        fileName: sub.fileName,
        fileType: sub.fileType,
        fileSizeBytes: sub.fileSizeBytes,
        status: 'Submitted',
        notes: sub.notes,
      };

      if (firebaseUser && firebaseUser.emailVerified && !effectiveOffline) {
        const path = `users/${firebaseUser.uid}/submissions/${id}`;
        try {
          await setDoc(doc(db, `users/${firebaseUser.uid}/submissions`, id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setLastSyncedAt(new Date().toISOString());
        } catch (err) {
          if (isFirestoreUnavailableError(err)) {
            setSyncStatus('offline');
            await queueSyncMutation({
              id: `q_${id}`,
              collection: 'submissions',
              action: 'upsert',
              docId: id,
              payload,
              queuedAt: new Date().toISOString(),
            });
            setPendingSyncCount((await getSyncQueue()).length);
          } else {
            handleFirestoreError(err, OperationType.CREATE, path);
          }
        }
      } else if (firebaseUser) {
        await queueSyncMutation({
          id: `q_${id}`,
          collection: 'submissions',
          action: 'upsert',
          docId: id,
          payload,
          queuedAt: new Date().toISOString(),
        });
        setPendingSyncCount((await getSyncQueue()).length);
      }

      if (profile.pushEnabled) {
        await dispatchDevicePushNotification(
          `Submitted: ${sub.courseCode}`,
          `${sub.fileName} uploaded successfully.`,
        );
      }
      announce(`Assignment "${sub.title}" submitted.`);
    },
    [
      announce,
      cacheWorkspaceLocally,
      effectiveOffline,
      firebaseUser,
      profile.pushEnabled,
      profile.uid,
      submissions,
    ],
  );

  const downloadStoredFile = useCallback(
    async (blobId: string, fallbackName: string, fallbackNotes?: string) => {
      const stored = await getFileBlob(blobId);
      const link = document.createElement('a');
      if (stored?.dataUrl) {
        link.href = stored.dataUrl;
        link.download = stored.name || fallbackName;
      } else {
        const text = `Arba Minch University Study Material\nFile: ${fallbackName}\n\nNotes:\n${fallbackNotes || 'Cached offline summary.'}\n`;
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        link.href = URL.createObjectURL(blob);
        link.download = fallbackName.endsWith('.txt') ? fallbackName : `${fallbackName}.txt`;
      }
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
    [],
  );

  const isGateUnlocked = useMemo(() => {
    return Boolean(authToken && sessionUnlocked);
  }, [authToken, sessionUnlocked]);

  const enterOfflineCachedSession = useCallback(async () => {
    return false;
  }, []);

  const value: PortalContextValue = {
    authReady,
    authToken,
    registeredPhone,
    firebaseUser,
    isGateUnlocked,
    isOfflineSession,
    networkOnline,
    simulatedOffline,
    effectiveOffline,
    toggleSimulatedOffline: () => setSimulatedOffline((v) => !v),
    profile,
    verification,
    savedDeviceRecovery,
    biometricCredential,
    pushPermission,
    folders,
    materials,
    submissions,
    notifications,
    selectedDepartmentId,
    setSelectedDepartmentId,
    syncStatus,
    lastSyncedAt,
    pendingSyncCount,
    liveAnnouncement,
    announce,
    registerStudentAccount,
    loginWithPhoneAndPassword,
    signInWithGoogleAccount,
    completeEmailVerificationLocal,
    completePhoneVerification,
    unlockWithSavedDeviceRecovery,
    enterOfflineCachedSession,
    signOutPortal,
    forgetDeviceRecovery,
    updateProfileSettings,
    enrollBiometrics,
    disableBiometrics,
    enablePushNotifications,
    sendTestPushNotification,
    markNotificationRead,
    createFolder,
    addStudyMaterial,
    toggleMaterialStar,
    toggleMaterialOfflineCache,
    moveMaterialToFolder,
    deleteMaterial,
    submitAssignment,
    downloadStoredFile,
    syncNow,
  };

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
};

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal must be used inside PortalProvider');
  return ctx;
}
