export type MembershipApplication = {
  id: string;
  full_name: string;
  email: string;
  school_name: string;
  school_id: string | null;
  invite_user_id: string | null;
  invite_username: string | null;
};
export type ApprovalClaim = {
  claimed: boolean;
  approved?: boolean;
  claim_token?: string;
  application?: MembershipApplication;
};
export type ApprovalGateway = {
  claim: (
    id: string,
    actor: string,
    school: string,
    source: string | null,
  ) => Promise<ApprovalClaim>;
  createUser: (application: MembershipApplication) => Promise<string>;
  remember: (id: string, token: string, user: string, username: string) => Promise<void>;
  prepare: (
    id: string,
    token: string,
    actor: string,
  ) => Promise<{ approved: boolean; username: string }>;
  release: (id: string, token: string, message: string) => Promise<void>;
};
export function applicationUsername(name: string) {
  const base =
    name
      .toLocaleLowerCase('tr')
      .replace(/ı/g, 'i')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '')
      .slice(0, 30)
      .replace(/\.+$/g, '') || 'ogretmen';
  return base.length >= 3 ? base : 'uye.' + base;
}
export async function approveMembership(
  gateway: ApprovalGateway,
  input: { id: string; actor: string; school: string; source: string | null },
) {
  const claim = await gateway.claim(input.id, input.actor, input.school, input.source);
  if (!claim.claimed) return { approved: true, alreadyApproved: true };
  const a = claim.application;
  const token = claim.claim_token;
  if (!a || !token) throw new Error('Başvuru işleme alınamadı.');
  try {
    const uid = a.invite_user_id || (await gateway.createUser(a));
    const username = a.invite_username || applicationUsername(a.full_name);
    await gateway.remember(a.id, token, uid, username);
    return await gateway.prepare(a.id, token, input.actor);
  } catch (error) {
    await gateway.release(a.id, token, 'Hesap hazırlığı tamamlanamadı. İşlem yeniden denenebilir.');
    throw error;
  }
}
