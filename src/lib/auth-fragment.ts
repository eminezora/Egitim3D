/** The Supabase server still verifies these tokens; presence is not authentication. */
export function readAuthFragment(hash: string) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  if (params.has('error') || params.has('error_code')) return null;
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  const type = params.get('type');
  if (!access_token || !refresh_token || !['invite', 'recovery'].includes(type || '')) return null;
  return { access_token, refresh_token };
}
