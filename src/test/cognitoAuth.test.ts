import { describe, expect, it } from 'vitest';
import {
  cognitoConfirmForgotPassword,
  cognitoConfirmSignUp,
  cognitoForgotPassword,
  cognitoRefreshIdToken,
  cognitoRestoreSession,
  cognitoSignIn,
  cognitoSignUp,
  validateCognitoPassword,
} from '../services/cognitoAuth';

describe('Cognito Auth Service', () => {
  it('enforces the Cognito User Pool password policy', () => {
    expect(validateCognitoPassword('short1A')).toMatch(/8 characters/i);
    expect(validateCognitoPassword('alllowercase1')).toMatch(/uppercase/i);
    expect(validateCognitoPassword('ALLUPPERCASE1')).toMatch(/lowercase/i);
    expect(validateCognitoPassword('NoNumbersHere')).toMatch(/number/i);
    expect(validateCognitoPassword('ValidPass1')).toBeNull();
  });

  it('fails gracefully with clear messages when AWS env vars are unset', async () => {
    const signUp = await cognitoSignUp('Alice', 'alice@example.com', 'ValidPass1');
    expect(signUp.ok).toBe(false);
    if (!signUp.ok) expect(signUp.error).toMatch(/not configured/i);

    const confirm = await cognitoConfirmSignUp('alice@example.com', '123456');
    expect(confirm.ok).toBe(false);

    const signIn = await cognitoSignIn('alice@example.com', 'ValidPass1');
    expect(signIn.ok).toBe(false);

    const forgot = await cognitoForgotPassword('alice@example.com');
    expect(forgot.ok).toBe(false);

    const confirmReset = await cognitoConfirmForgotPassword(
      'alice@example.com',
      '123456',
      'ValidPass2'
    );
    expect(confirmReset.ok).toBe(false);

    expect(await cognitoRestoreSession()).toBeNull();
    expect(await cognitoRefreshIdToken()).toBeNull();
  });
});
