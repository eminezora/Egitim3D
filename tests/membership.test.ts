import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  approveMembership,
  applicationUsername,
  type ApprovalGateway,
} from '../src/lib/membership';
import { activationUrl, applicationMail, activationMail, smtpSettings } from '../src/lib/mail';
const application = {
  id: '00000000-0000-4000-8000-000000000111',
  full_name: 'Ayşe Bingöl',
  email: 'teacher@example.test',
  school_name: 'Anaokulu',
  school_id: 'school',
  invite_user_id: null,
  invite_username: null,
};
function fixture() {
  const calls: string[] = [];
  const gateway: ApprovalGateway = {
    async claim() {
      calls.push('claim');
      return { claimed: true, claim_token: 'token', application };
    },
    async createUser() {
      calls.push('create');
      return 'user';
    },
    async remember() {
      calls.push('remember');
    },
    async prepare() {
      calls.push('prepare');
      return { approved: true, username: 'ayse.bingol' };
    },
    async release(_id, _token, message) {
      calls.push('release');
      assert.ok(!message.includes('sensitive-token'));
    },
  };
  return { gateway, calls };
}
const input = { id: application.id, actor: 'admin', school: 'school', source: null };
test('Tek onay hesabı hazırlar; parola oluşturmaz, rol ve alıcı başvurudan gelir', async () => {
  const { gateway, calls } = fixture();
  const result = await approveMembership(gateway, input);
  assert.equal(result.approved, true);
  assert.deepEqual(calls, ['claim', 'create', 'remember', 'prepare']);
});
test('Tekrarlanan onay yeni kullanıcı veya davet oluşturmaz', async () => {
  const { gateway, calls } = fixture();
  gateway.claim = async () => ({ claimed: false, approved: true });
  assert.equal((await approveMembership(gateway, input)).approved, true);
  assert.equal(calls.length, 0);
});
test('Hesap hazırlığı kesilirse kilit bırakılır; hatalı başvuru onaylanmaz', async () => {
  const { gateway, calls } = fixture();
  gateway.createUser = async () => {
    throw new Error('sensitive-token');
  };
  await assert.rejects(approveMembership(gateway, input));
  assert.deepEqual(calls, ['claim', 'release']);
});
test('Yarım kalan onay, kayıtlı Auth kullanıcısını yeniden kullanır', async () => {
  const { gateway, calls } = fixture();
  gateway.claim = async () => ({
    claimed: true,
    claim_token: 'token',
    application: { ...application, invite_user_id: 'existing' },
  });
  await approveMembership(gateway, input);
  assert.deepEqual(calls, ['remember', 'prepare']);
});
test('Türkçe adlardan izin verilen uzunlukta, başvuruya bağlı kullanıcı adı üretilir', () => {
  const username = applicationUsername('Ayşe Bingöl ŞİMŞEK', application.id);
  assert.match(username, /^[a-z0-9._-]{3,40}$/);
  assert.ok(username.startsWith('ayse.bingol.simsek.'));
  assert.notEqual(
    username,
    applicationUsername('Ayşe Bingöl ŞİMŞEK', '11111111-0000-4000-8000-000000000111'),
  );
});
test('Yönetici bildirimi doğru alıcıya gider ve e-postadan doğrudan onay verilemez', () => {
  const m = applicationMail(
    'admin@example.test',
    { ...application, full_name: '<img src=x onerror=evil>' },
    'https://egitim3d.example',
  );
  assert.equal(m.to, 'admin@example.test');
  assert.ok(m.html.includes('&lt;img'));
  assert.ok(!m.html.includes('<img'));
  assert.ok(m.text.includes('/panel/yonetim#basvuru-'));
  assert.ok(!m.text.includes('token_hash'));
});
test('Öğretmen daveti kişisel kullanıcı adı ve tek kullanımlık parola bağlantısı taşır', () => {
  const link = activationUrl('https://egitim3d.example', 'test-token', 'invite');
  const u = new URL(link);
  assert.equal(u.pathname, '/auth/callback');
  assert.equal(u.searchParams.get('next'), '/aktivasyon');
  assert.equal(u.searchParams.get('type'), 'invite');
  const m = activationMail(
    application.email,
    { ...application, invite_username: 'ayse.bingol' },
    link,
  );
  assert.ok(m.text.includes('ayse.bingol'));
  assert.ok(m.html.includes('parolamı belirle'));
  assert.ok(!m.text.includes('Varsayılan parola'));
});
test('SMTP ayarları eksik veya şifresiz ise gönderime hazır sayılmaz; güvensiz port kabul edilmez', () => {
  assert.equal(smtpSettings({}), null);
  const cfg = {
    SMTP_HOST: 'smtp.gmail.com',
    SMTP_PORT: '465',
    SMTP_USER: 'admin@example.test',
    SMTP_PASS: 'fake-test-pass',
  };
  assert.equal(smtpSettings(cfg)?.from, 'admin@example.test');
  assert.equal(smtpSettings({ ...cfg, SMTP_PORT: '25' }), null);
  assert.equal(smtpSettings({ ...cfg, SMTP_PASS: '' }), null);
});
