'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export async function post(url: string, data: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'İşlem tamamlanamadı');
  return result;
}
export function SubmitForm({
  endpoint = '/api/actions',
  op,
  children,
  button = 'Kaydet',
  transform,
  success = 'İşlem kaydedildi.',
  redirect,
}: {
  endpoint?: string;
  op?: string;
  children: React.ReactNode;
  button?: string;
  transform?: (data: Record<string, FormDataEntryValue>) => unknown;
  success?: string;
  redirect?: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <form
      className="form-stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage('');
        setError(false);
        try {
          const raw = Object.fromEntries(new FormData(e.currentTarget));
          const data = transform ? transform(raw) : raw;
          await post(endpoint, op ? { op, payload: data } : data);
          setMessage(success);
          if (redirect) router.push(redirect);
          router.refresh();
        } catch (err) {
          setError(true);
          setMessage(err instanceof Error ? err.message : 'İşlem tamamlanamadı');
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <button className="button" disabled={busy}>
        {busy ? 'İşleniyor…' : button}
      </button>
      {message && (
        <div role="status" className={'alert' + (error ? ' error' : '')}>
          {message}
        </div>
      )}
    </form>
  );
}
export function Field({
  name,
  label,
  type = 'text',
  required = true,
  defaultValue = '',
  options,
  area = false,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
  options?: { value: string; label: string }[];
  area?: boolean;
}) {
  return (
    <label>
      {label}
      {options ? (
        <select name={name} required={required} defaultValue={defaultValue}>
          <option value="">Seçin</option>
          {options.map((o) => (
            <option value={o.value} key={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : area ? (
        <textarea name={name} required={required} defaultValue={defaultValue} maxLength={6000} />
      ) : (
        <input
          name={name}
          type={type}
          required={required}
          defaultValue={defaultValue}
          maxLength={type === 'number' ? undefined : 6000}
        />
      )}
    </label>
  );
}
export function AuthForm({
  mode = 'login',
  redirectTo = '/panel',
}: {
  mode?: 'login' | 'reset' | 'password';
  redirectTo?: string;
}) {
  const [reset, setReset] = useState(mode === 'reset');
  const password = mode === 'password';
  return (
    <>
      <SubmitForm
        endpoint="/api/auth"
        button={password ? 'Parolamı belirle' : reset ? 'Sıfırlama bağlantısı gönder' : 'Giriş Yap'}
        redirect={password || !reset ? redirectTo : undefined}
        success="Bağlantı, kayıtlı bir hesap varsa e-posta adresinize gönderildi."
        transform={(raw) =>
          password
            ? { op: 'password', password: raw.password }
            : reset
              ? { op: 'reset', email: raw.email }
              : { identifier: raw.identifier, password: raw.password }
        }
      >
        {password ? (
          <label>
            Yeni parola (en az 8 karakter)
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              required
              minLength={8}
            />
          </label>
        ) : reset ? (
          <Field name="email" label="Doğrulanmış e-posta" type="email" />
        ) : (
          <>
            <label>
              Kullanıcı adı veya doğrulanmış e-posta
              <input name="identifier" required autoComplete="username" />
            </label>
            <label>
              Parola
              <input name="password" type="password" required autoComplete="current-password" />
            </label>
          </>
        )}
      </SubmitForm>
      {!password && (
        <button
          className="text-link spacer"
          style={{ border: 0, background: 'none' }}
          onClick={() => setReset(!reset)}
        >
          {reset ? 'Girişe dön' : 'Parolamı unuttum'}
        </button>
      )}
    </>
  );
}
export function Logout() {
  const router = useRouter();
  return (
    <button
      className="button secondary small"
      onClick={async () => {
        await post('/api/auth', { op: 'logout' });
        router.push('/giris');
        router.refresh();
      }}
    >
      Oturumu kapat
    </button>
  );
}
