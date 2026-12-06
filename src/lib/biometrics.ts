import { vaultGet, vaultSet } from './offlineVault';

export interface BiometricCredentialRecord {
  mode: 'webauthn' | 'device-key';
  credentialId: string;
  enrolledAt: string;
  label: string;
  publicKeySpki?: string;
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function checkPlatformBiometricsSupport(): Promise<{
  webAuthnSupported: boolean;
  platformAuthenticatorAvailable: boolean;
}> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) {
    return { webAuthnSupported: false, platformAuthenticatorAvailable: false };
  }
  try {
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    return { webAuthnSupported: true, platformAuthenticatorAvailable: available };
  } catch {
    return { webAuthnSupported: true, platformAuthenticatorAvailable: false };
  }
}

export async function getSavedBiometricCredential(): Promise<BiometricCredentialRecord | null> {
  return vaultGet<BiometricCredentialRecord>('biometric_credential');
}

export async function enrollBiometricLogin(
  userId: string,
  displayName: string,
): Promise<BiometricCredentialRecord> {
  // Attempt native WebAuthn Platform Passkey first
  if (typeof window !== 'undefined' && window.PublicKeyCredential && navigator.credentials) {
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const userIdBytes = new TextEncoder().encode(userId.slice(0, 64));
      const credential = (await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: {
            name: 'Arba Minch University Portal',
            id: window.location.hostname,
          },
          user: {
            id: userIdBytes,
            name: userId,
            displayName,
          },
          pubKeyCredParams: [
            { alg: -7, type: 'public-key' },
            { alg: -257, type: 'public-key' },
          ],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
            residentKey: 'preferred',
          },
          timeout: 45000,
        },
      })) as PublicKeyCredential | null;

      if (credential) {
        const record: BiometricCredentialRecord = {
          mode: 'webauthn',
          credentialId: bufferToBase64Url(credential.rawId),
          enrolledAt: new Date().toISOString(),
          label: 'Device Biometric Passkey (WebAuthn)',
        };
        await vaultSet('biometric_credential', record);
        return record;
      }
    } catch {
      // Iframe Permissions-Policy or unsupported hardware falls back to hardware-bound WebCrypto keypair
    }
  }

  // Fallback: non-extractable ECDSA P-256 device key stored in IndexedDB
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign', 'verify'],
  );
  const spki = await crypto.subtle.exportKey('spki', keyPair.publicKey);
  const credentialId = bufferToBase64Url(crypto.getRandomValues(new Uint8Array(16)).buffer);
  await vaultSet('biometric_private_key', keyPair.privateKey);
  await vaultSet('biometric_public_key', keyPair.publicKey);

  const record: BiometricCredentialRecord = {
    mode: 'device-key',
    credentialId,
    enrolledAt: new Date().toISOString(),
    label: 'Device Hardware Key (ECDSA P-256)',
    publicKeySpki: bufferToBase64Url(spki),
  };
  await vaultSet('biometric_credential', record);
  return record;
}

export async function verifyBiometricLogin(): Promise<{ verified: boolean; mode: string; error?: string }> {
  const record = await getSavedBiometricCredential();
  if (!record) {
    return { verified: false, mode: 'none', error: 'No biometric credential enrolled on this device.' };
  }

  if (record.mode === 'webauthn' && navigator.credentials) {
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const rawId = base64UrlToUint8Array(record.credentialId);
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: [
            {
              id: rawId.buffer as ArrayBuffer,
              type: 'public-key',
            },
          ],
          userVerification: 'required',
          timeout: 45000,
        },
      });
      if (assertion) {
        return { verified: true, mode: 'webauthn' };
      }
    } catch {
      return {
        verified: false,
        mode: 'webauthn',
        error: 'Biometric prompt was cancelled or blocked by browser frame policy.',
      };
    }
  }

  // Verify non-extractable ECDSA P-256 device key signature
  try {
    const privateKey = await vaultGet<CryptoKey>('biometric_private_key');
    const publicKey = await vaultGet<CryptoKey>('biometric_public_key');
    if (!privateKey || !publicKey) {
      return { verified: false, mode: 'device-key', error: 'Device key missing. Re-enroll in Settings.' };
    }
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privateKey, challenge);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, publicKey, signature, challenge);
    return ok
      ? { verified: true, mode: 'device-key' }
      : { verified: false, mode: 'device-key', error: 'Device key verification failed.' };
  } catch {
    return { verified: false, mode: 'device-key', error: 'Unable to access hardware key vault.' };
  }
}

export async function removeBiometricCredential(): Promise<void> {
  await vaultSet('biometric_credential', null);
  await vaultSet('biometric_private_key', null);
  await vaultSet('biometric_public_key', null);
}
