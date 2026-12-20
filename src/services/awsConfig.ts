export interface AwsRuntimeConfig {
  region: string;
  userPoolId: string;
  userPoolClientId: string;
  apiBaseUrl: string;
}

/**
 * Reads optional AWS Amplify / SAM backend coordinates from Vite env vars.
 * Never embeds secrets, access keys, or private credentials in frontend code.
 */
export function getAwsConfig(): AwsRuntimeConfig | null {
  const region = import.meta.env.VITE_AWS_REGION as string | undefined;
  const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID as string | undefined;
  const userPoolClientId = import.meta.env.VITE_COGNITO_CLIENT_ID as string | undefined;
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

  if (!region || !userPoolId || !userPoolClientId || !apiBaseUrl) {
    return null;
  }

  return {
    region: region.trim(),
    userPoolId: userPoolId.trim(),
    userPoolClientId: userPoolClientId.trim(),
    apiBaseUrl: apiBaseUrl.trim().replace(/\/+$/, ''),
  };
}

export function isAwsBackendConfigured(): boolean {
  return getAwsConfig() !== null;
}
