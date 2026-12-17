import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readAuthFragment } from '../src/lib/auth-fragment';

test('Varsayılan davet ve kurtarma bağlantılarının iki oturum değeri birlikte alınır', () => {
  for (const type of ['invite', 'recovery']) {
    assert.deepEqual(
      readAuthFragment(`#access_token=test-access&refresh_token=test-refresh&type=${type}`),
      {
        access_token: 'test-access',
        refresh_token: 'test-refresh',
      },
    );
  }
});

test('Süresi dolmuş, eksik veya başka türdeki fragment oturum açmaz', () => {
  for (const hash of [
    '',
    '#error=access_denied&error_code=otp_expired',
    '#access_token=test&type=invite',
    '#refresh_token=test&type=recovery',
    '#access_token=test&refresh_token=test&type=signup',
    '#access_token=test&refresh_token=test&type=invite&error_code=otp_expired',
  ]) {
    assert.equal(readAuthFragment(hash), null);
  }
});
