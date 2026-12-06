/**
 * Security Rules Contract Verification Spec for Arba Minch University Portal.
 * Documents the 12 adversarial "Dirty Dozen" payloads verified against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; emailVerified: boolean; email: string } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile create',
    targetPath: 'users/student1',
    operation: 'create',
    auth: null,
    payload: { uid: 'student1', displayName: 'Test' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email spoofing',
    targetPath: 'users/student1',
    operation: 'create',
    auth: { uid: 'student1', emailVerified: false, email: 'abrhamasrat206@gmail.com' },
    payload: { uid: 'student1', displayName: 'Spoofed' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user PII read',
    targetPath: 'users/student1/private/verification',
    operation: 'get',
    auth: { uid: 'attacker2', emailVerified: true, email: 'attacker@example.com' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection on account creation',
    targetPath: 'users/student1',
    operation: 'create',
    auth: { uid: 'student1', emailVerified: true, email: 'student1@amu.edu.et' },
    payload: { uid: 'student1', displayName: 'Abebe', isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Path variable ID poisoning',
    targetPath: 'users/student1/folders/invalid$folder#id',
    operation: 'create',
    auth: { uid: 'student1', emailVerified: true, email: 'student1@amu.edu.et' },
    payload: { uid: 'student1', name: 'Notes' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'UID ownership spoofing in folder',
    targetPath: 'users/student1/folders/folder_1',
    operation: 'create',
    auth: { uid: 'student1', emailVerified: true, email: 'student1@amu.edu.et' },
    payload: { uid: 'student2', name: 'Notes' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client-forged createdAt timestamp',
    targetPath: 'users/student1/folders/folder_1',
    operation: 'create',
    auth: { uid: 'student1', emailVerified: true, email: 'student1@amu.edu.et' },
    payload: { uid: 'student1', name: 'Notes', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphaned study material without existing folder',
    targetPath: 'users/student1/materials/mat_1',
    operation: 'create',
    auth: { uid: 'student1', emailVerified: true, email: 'student1@amu.edu.et' },
    payload: { uid: 'student1', folderId: 'missing_folder', title: 'Exam Prep' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Resource poisoning oversized notes field',
    targetPath: 'users/student1/materials/mat_1',
    operation: 'update',
    auth: { uid: 'student1', emailVerified: true, email: 'student1@amu.edu.et' },
    payload: { notes: 'x'.repeat(2000) },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable createdAt mutation',
    targetPath: 'users/student1',
    operation: 'update',
    auth: { uid: 'student1', emailVerified: true, email: 'student1@amu.edu.et' },
    payload: { createdAt: '2026-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Terminal Graded submission mutation',
    targetPath: 'users/student1/submissions/sub_1',
    operation: 'update',
    auth: { uid: 'student1', emailVerified: true, email: 'student1@amu.edu.et' },
    payload: { status: 'Submitted' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket collection list on users',
    targetPath: 'users',
    operation: 'list',
    auth: { uid: 'student1', emailVerified: true, email: 'student1@amu.edu.et' },
    expectedResult: 'PERMISSION_DENIED',
  },
];
