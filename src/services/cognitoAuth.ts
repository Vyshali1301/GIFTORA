import {
  createCognitoAuth,
  decodeJWT,
  sessionStorageAdapter,
  type CognitoAuth,
} from 'amazon-cognito-identity-js';
import { getAwsConfig } from './awsConfig';
import { setStoredIdToken } from './giftoraApi';

export interface CognitoUserInfo {
  id: string;
  email: string;
  name: string;
}

export type CognitoAuthResult<T extends object = Record<string, unknown>> =
  | ({ ok: true } & T)
  | { ok: false; error: string; code?: string };

let cachedClient: { key: string; auth: CognitoAuth } | null = null;

function getCognitoClient(): CognitoAuth | null {
  const cfg = getAwsConfig();
  if (!cfg) return null;
  const cacheKey = `${cfg.region}:${cfg.userPoolId}:${cfg.userPoolClientId}`;
  if (!cachedClient || cachedClient.key !== cacheKey) {
    cachedClient = {
      key: cacheKey,
      auth: createCognitoAuth({
        userPoolId: cfg.userPoolId,
        clientId: cfg.userPoolClientId,
        region: cfg.region,
        // Per-tab sessionStorage so two tabs signed into different accounts stay isolated
        tokenStorage: sessionStorageAdapter,
      }),
    };
  }
  return cachedClient.auth;
}

function extractUserFromIdToken(idToken: string, fallbackEmail = ''): CognitoUserInfo {
  const payload = decodeJWT(idToken).payload;
  const email = String(payload.email ?? fallbackEmail);
  const name = String(payload.name ?? (email.split('@')[0] || 'Guest'));
  const id = String(payload.sub ?? email);
  return { id, email, name };
}

/**
 * Enforces the Cognito User Pool password policy defined in backend/template.yaml:
 * - Minimum 8 characters
 * - At least one lowercase letter
 * - At least one uppercase letter
 * - At least one number
 */
export function validateCognitoPassword(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number.';
  }
  return null;
}

function mapCognitoError(err: unknown): { message: string; code?: string } {
  const raw = err as { code?: string; name?: string; message?: string } | null;
  const code = raw?.name || raw?.code;
  switch (code) {
    case 'NotAuthorizedException':
      return { message: 'Incorrect email or password. Please try again.', code };
    case 'UserNotFoundException':
      return { message: 'No account found with that email address.', code };
    case 'UsernameExistsException':
      return {
        message: 'An account with this email already exists. Please sign in instead.',
        code,
      };
    case 'UserNotConfirmedException':
      return {
        message: 'Please verify your email address with the code sent to your inbox.',
        code,
      };
    case 'CodeMismatchException':
      return { message: 'Invalid verification code. Please double-check and try again.', code };
    case 'ExpiredCodeException':
      return { message: 'That verification code has expired. Please request a new one.', code };
    case 'InvalidPasswordException':
      return {
        message:
          'Password must be at least 8 characters and include uppercase, lowercase, and a number.',
        code,
      };
    case 'InvalidParameterException':
      return { message: raw?.message || 'Please check your input and try again.', code };
    case 'LimitExceededException':
    case 'TooManyRequestsException':
      return {
        message: 'Too many attempts. Please wait a moment and try again.',
        code,
      };
    case 'UserUnAuthenticatedException':
      return {
        message: 'Your session has expired. Please sign in again.',
        code,
      };
    case 'NetworkError':
      return {
        message: 'Network error while reaching the authentication service. Please try again.',
        code,
      };
    default:
      if (raw?.message && /network|fetch/i.test(raw.message)) {
        return {
          message: 'Network error while reaching the authentication service. Please try again.',
          code: 'NetworkError',
        };
      }
      return {
        message: raw?.message || 'Authentication request failed. Please try again.',
        code,
      };
  }
}

export async function cognitoSignUp(
  name: string,
  email: string,
  password: string
): Promise<CognitoAuthResult<{ email: string; userConfirmed: boolean }>> {
  const auth = getCognitoClient();
  if (!auth) {
    return { ok: false, error: 'AWS Cognito is not configured in this environment.' };
  }
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  const pwdErr = validateCognitoPassword(password);
  if (pwdErr) return { ok: false, error: pwdErr, code: 'InvalidPasswordException' };

  try {
    const res = await auth.signUp({
      username: cleanEmail,
      password,
      options: {
        userAttributes: {
          email: cleanEmail,
          name: cleanName,
        },
      },
    });
    return {
      ok: true,
      email: cleanEmail,
      userConfirmed: Boolean(res.isSignUpComplete),
    };
  } catch (err) {
    const mapped = mapCognitoError(err);
    return { ok: false, error: mapped.message, code: mapped.code };
  }
}

export async function cognitoConfirmSignUp(
  email: string,
  code: string
): Promise<CognitoAuthResult> {
  const auth = getCognitoClient();
  if (!auth) {
    return { ok: false, error: 'AWS Cognito is not configured in this environment.' };
  }
  const cleanCode = code.trim();
  if (!cleanCode) {
    return { ok: false, error: 'Please enter the verification code from your email.' };
  }

  try {
    await auth.confirmSignUp({
      username: email.trim().toLowerCase(),
      confirmationCode: cleanCode,
    });
    return { ok: true };
  } catch (err) {
    const mapped = mapCognitoError(err);
    return { ok: false, error: mapped.message, code: mapped.code };
  }
}

export async function cognitoResendConfirmationCode(
  email: string
): Promise<CognitoAuthResult> {
  const auth = getCognitoClient();
  if (!auth) {
    return { ok: false, error: 'AWS Cognito is not configured in this environment.' };
  }

  try {
    await auth.resendSignUpCode({ username: email.trim().toLowerCase() });
    return { ok: true };
  } catch (err) {
    const mapped = mapCognitoError(err);
    return { ok: false, error: mapped.message, code: mapped.code };
  }
}

export async function cognitoSignIn(
  email: string,
  password: string
): Promise<CognitoAuthResult<{ user: CognitoUserInfo; idToken: string }>> {
  const auth = getCognitoClient();
  if (!auth) {
    return { ok: false, error: 'AWS Cognito is not configured in this environment.' };
  }
  const cleanEmail = email.trim().toLowerCase();

  try {
    const signInOutput = await auth.signIn({
      username: cleanEmail,
      password,
    });

    if (!signInOutput.isSignedIn) {
      if (signInOutput.nextStep.signInStep === 'CONFIRM_SIGN_UP') {
        return {
          ok: false,
          error: 'Please verify your email address with the code sent to your inbox.',
          code: 'UserNotConfirmedException',
        };
      }
      return {
        ok: false,
        error: `Additional sign-in step required (${signInOutput.nextStep.signInStep}).`,
        code: signInOutput.nextStep.signInStep,
      };
    }

    const session = await auth.fetchAuthSession();
    const idToken = session.tokens?.idToken?.toString();
    if (!idToken) {
      setStoredIdToken(null);
      return {
        ok: false,
        error: 'Sign-in succeeded, but no ID token was returned.',
      };
    }

    setStoredIdToken(idToken);
    return {
      ok: true,
      user: extractUserFromIdToken(idToken, cleanEmail),
      idToken,
    };
  } catch (err) {
    const mapped = mapCognitoError(err);
    return { ok: false, error: mapped.message, code: mapped.code };
  }
}

export async function cognitoSignOut(): Promise<void> {
  setStoredIdToken(null);
  const auth = getCognitoClient();
  if (!auth) return;
  try {
    await auth.signOut();
  } catch {
    // Ignore errors when signing out an already-expired session
  }
}

export async function cognitoRestoreSession(): Promise<CognitoUserInfo | null> {
  const auth = getCognitoClient();
  if (!auth) return null;
  try {
    const session = await auth.fetchAuthSession();
    const idToken = session.tokens?.idToken?.toString();
    if (!idToken) {
      setStoredIdToken(null);
      return null;
    }
    setStoredIdToken(idToken);
    return extractUserFromIdToken(idToken);
  } catch {
    setStoredIdToken(null);
    return null;
  }
}

export async function cognitoRefreshIdToken(): Promise<string | null> {
  const auth = getCognitoClient();
  if (!auth) return null;
  try {
    const session = await auth.fetchAuthSession({ forceRefresh: true });
    const idToken = session.tokens?.idToken?.toString() ?? null;
    setStoredIdToken(idToken);
    return idToken;
  } catch {
    setStoredIdToken(null);
    return null;
  }
}

export async function cognitoForgotPassword(
  email: string
): Promise<CognitoAuthResult> {
  const auth = getCognitoClient();
  if (!auth) {
    return { ok: false, error: 'AWS Cognito is not configured in this environment.' };
  }

  try {
    await auth.resetPassword({ username: email.trim().toLowerCase() });
    return { ok: true };
  } catch (err) {
    const mapped = mapCognitoError(err);
    return { ok: false, error: mapped.message, code: mapped.code };
  }
}

export async function cognitoConfirmForgotPassword(
  email: string,
  code: string,
  newPassword: string
): Promise<CognitoAuthResult> {
  const auth = getCognitoClient();
  if (!auth) {
    return { ok: false, error: 'AWS Cognito is not configured in this environment.' };
  }
  const cleanCode = code.trim();
  if (!cleanCode) {
    return { ok: false, error: 'Please enter the reset code sent to your email.' };
  }
  const pwdErr = validateCognitoPassword(newPassword);
  if (pwdErr) return { ok: false, error: pwdErr, code: 'InvalidPasswordException' };

  try {
    await auth.confirmResetPassword({
      username: email.trim().toLowerCase(),
      confirmationCode: cleanCode,
      newPassword,
    });
    return { ok: true };
  } catch (err) {
    const mapped = mapCognitoError(err);
    return { ok: false, error: mapped.message, code: mapped.code };
  }
}
