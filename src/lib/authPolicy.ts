/** Password entry is reserved for the designated traveler test account. */
export function isTestTravelerIdentifier(identifier?: string | null): boolean {
  const configuredEmail = (process.env.NEXT_PUBLIC_TEST_TRAVELER_EMAIL || 'test.traveler@mygrouptrip.in').trim().toLowerCase();
  const clean = identifier?.trim().toLowerCase() || '';
  return clean.includes('@') && clean === configuredEmail;
}

/** Never persist a partial login or a registration/recovery response as a session. */
export function requireAuthSession(data: any) {
  if (data?.account_deactivation || data?.is_new_user === true || data?.profile_complete === false ||
      typeof data?.token !== 'string' || !data.token.trim() ||
      typeof data?.user?.user_id !== 'string' || !data.user.user_id.trim()) {
    throw new Error('Sign-in could not be completed. Please verify your identity again.');
  }
  return data;
}
