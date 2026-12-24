export const SECRET_SALT = 'ALTAJER_PRO_WAEL_2026';
export const TRIAL_DAYS = 15;
const EPOCH_2025_MS = Date.UTC(2025, 0, 1);
const MS_PER_DAY = 86_400_000;

export function normalizeCode(code: string): string {
  return code.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

export function formatCode(code: string): string {
  const clean = normalizeCode(code).slice(0, 16);
  const parts: string[] = [];
  for (let i = 0; i < clean.length; i += 4) parts.push(clean.slice(i, i + 4));
  return parts.join('-');
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

async function sha256Hex(payload: string): Promise<string> {
  const enc = new TextEncoder();
  const hash = await crypto.subtle.digest('SHA-256', enc.encode(payload));
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export async function generateBrowserMachineCode(): Promise<string> {
  const raw = `${navigator.userAgent}|${navigator.language}|${screen.width}x${screen.height}|${Intl.DateTimeFormat().resolvedOptions().timeZone}`;
  const hex = (await sha256Hex(raw)).slice(0, 16);
  return formatCode(hex);
}

export async function generateActivationKey(
  machineCode: string,
  duration: 'lifetime' | 'yearly',
  baseDate = new Date()
): Promise<{ key: string; expiryDate: string | null }> {
  const normMc = normalizeCode(machineCode);
  if (normMc.length !== 16) {
    throw new Error('كود الجهاز يجب أن يتكون من 16 خانة (XXXX-XXXX-XXXX-XXXX)');
  }

  let typeDaysHex = 'FFFF';
  let expiryDate: string | null = null;

  if (duration === 'yearly') {
    const exp = new Date(Date.UTC(baseDate.getUTCFullYear() + 1, baseDate.getUTCMonth(), baseDate.getUTCDate()));
    const days = Math.max(1, Math.min(0xfffe, Math.floor((exp.getTime() - EPOCH_2025_MS) / MS_PER_DAY)));
    typeDaysHex = days.toString(16).toUpperCase().padStart(4, '0');
    expiryDate = new Date(EPOCH_2025_MS + days * MS_PER_DAY).toISOString().slice(0, 10);
  }

  const payload = `${normMc}|${typeDaysHex}`;
  const sig = (await hmacSha256Hex(SECRET_SALT, payload)).slice(0, 12);
  return {
    key: formatCode(typeDaysHex + sig),
    expiryDate,
  };
}

export async function validateActivationKey(
  machineCode: string,
  activationKey: string
): Promise<{ valid: boolean; isLifetime: boolean; expiryDate: string | null; message: string }> {
  const normMc = normalizeCode(machineCode);
  const cleanKey = normalizeCode(activationKey);

  if (cleanKey.length !== 16) {
    return {
      valid: false,
      isLifetime: false,
      expiryDate: null,
      message: 'صيغة كود التفعيل غير صحيحة (يجب أن يتكون من 16 خانة).',
    };
  }

  const typeDaysHex = cleanKey.slice(0, 4);
  const providedSig = cleanKey.slice(4);
  const expectedSig = (await hmacSha256Hex(SECRET_SALT, `${normMc}|${typeDaysHex}`)).slice(0, 12);

  if (providedSig !== expectedSig) {
    return {
      valid: false,
      isLifetime: false,
      expiryDate: null,
      message: 'كود التفعيل غير صالح لهذا الجهاز.',
    };
  }

  if (typeDaysHex === 'FFFF') {
    return {
      valid: true,
      isLifetime: true,
      expiryDate: null,
      message: 'تم تفعيل البرنامج بنجاح (نسخة دائمة مدى الحياة).',
    };
  }

  const days = parseInt(typeDaysHex, 16);
  if (!Number.isFinite(days) || days <= 0) {
    return {
      valid: false,
      isLifetime: false,
      expiryDate: null,
      message: 'تاريخ انتهاء الكود غير صالح.',
    };
  }

  const expiryMs = EPOCH_2025_MS + days * MS_PER_DAY;
  const expiryStr = new Date(expiryMs).toISOString().slice(0, 10);
  const todayStr = new Date().toISOString().slice(0, 10);
  if (todayStr > expiryStr) {
    return {
      valid: false,
      isLifetime: false,
      expiryDate: expiryStr,
      message: `انتهت صلاحية هذا الكود بتاريخ ${expiryStr}.`,
    };
  }

  return {
    valid: true,
    isLifetime: false,
    expiryDate: expiryStr,
    message: `تم تفعيل الاشتراك السنوي بنجاح حتى ${expiryStr}.`,
  };
}

export function evaluateLicenseSync(license: {
  firstRunIso: string;
  licenseKey: string;
  licenseType: 'Trial' | 'Yearly' | 'Lifetime';
  expiryIso: string;
}): {
  isAllowed: boolean;
  isActivated: boolean;
  daysRemaining: number;
  badgeText: string;
  badgeColor: string;
  message: string;
} {
  if (license.licenseType === 'Lifetime' && license.licenseKey) {
    return {
      isAllowed: true,
      isActivated: true,
      daysRemaining: 9999,
      badgeText: 'نسخة مفعلة (دائمة)',
      badgeColor: '#16A34A',
      message: 'النسخة مفعلة مدى الحياة.',
    };
  }

  if (license.licenseType === 'Yearly' && license.licenseKey) {
    const rem = Math.max(0, Math.ceil((new Date(license.expiryIso).getTime() - Date.now()) / MS_PER_DAY));
    return {
      isAllowed: rem > 0,
      isActivated: rem > 0,
      daysRemaining: rem,
      badgeText: rem > 0 ? `نسخة مفعلة: متبقي ${rem} يوم` : 'انتهى الاشتراك السنوي',
      badgeColor: rem > 0 ? '#0284C7' : '#DC2626',
      message: rem > 0 ? `الاشتراك السنوي ساري حتى ${license.expiryIso.slice(0, 10)}` : 'انتهت صلاحية الاشتراك السنوي.',
    };
  }

  const elapsed = (Date.now() - new Date(license.firstRunIso).getTime()) / MS_PER_DAY;
  const trialRem = Math.max(0, Math.ceil(TRIAL_DAYS - elapsed));
  return {
    isAllowed: trialRem > 0,
    isActivated: false,
    daysRemaining: trialRem,
    badgeText: trialRem > 0 ? `تجريبية: متبقي ${trialRem} يوم` : 'انتهت الفترة التجريبية',
    badgeColor: trialRem > 0 ? '#D97706' : '#DC2626',
    message:
      trialRem > 0
        ? `أنت تستخدم الفترة التجريبية المجانية (${trialRem} يوم متبقي).`
        : 'انتهت الفترة التجريبية (15 يوماً). يرجى التواصل مع الدعم الفني 01222355769.',
  };
}
