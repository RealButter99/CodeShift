import got from 'got';
import { getProgress, setLicenseKey } from './storage.js';

const API_BASE = 'https://api.codeshift.dev';
const LICENSE_REGEX = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

export interface LicenseValidationResult {
  valid: boolean;
  message: string;
  plan?: string;
}

export function isValidLicenseFormat(key: string): boolean {
  return LICENSE_REGEX.test(key.toUpperCase());
}

export async function validateLicense(licenseKey: string): Promise<LicenseValidationResult> {
  const normalized = licenseKey.toUpperCase().trim();

  if (!isValidLicenseFormat(normalized)) {
    return {
      valid: false,
      message: 'Invalid license key format. Expected: XXXX-XXXX-XXXX-XXXX',
    };
  }

  const { userId } = getProgress();

  try {
    const response = await got.post(`${API_BASE}/validate`, {
      json: { licenseKey: normalized, userId },
      timeout: { request: 10000 },
    }).json<{ valid: boolean; plan: string; message?: string }>();

    if (response.valid) {
      setLicenseKey(normalized);
      return {
        valid: true,
        message: `License activated! Welcome to CodeShift Pro (${response.plan} plan).`,
        plan: response.plan,
      };
    }

    return {
      valid: false,
      message: response.message ?? 'License key not found. Check your key or visit codeshift.dev/upgrade',
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes('ENOTFOUND')) {
      return {
        valid: false,
        message: 'No internet connection. Connect to the internet and try again.',
      };
    }
    if (err instanceof Error && err.message.includes('Response code 404')) {
      return {
        valid: false,
        message: 'License key not found. Purchase a license at codeshift.dev/upgrade',
      };
    }
    if (err instanceof Error && err.message.includes('Response code 429')) {
      return {
        valid: false,
        message: 'Too many attempts. Please wait a moment and try again.',
      };
    }
    return {
      valid: false,
      message: 'Could not validate license right now. Try again shortly.',
    };
  }
}

export function isPro(): boolean {
  return getProgress().isPro;
}
