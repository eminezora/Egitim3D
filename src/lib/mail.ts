import nodemailer from 'nodemailer';
import { z } from 'zod';
export type MailMessage = { to: string; subject: string; text: string; html: string };
export function smtpSettings(env: Record<string, string | undefined> = process.env) {
  const settings = z
    .object({
      host: z.string().min(1),
      port: z.coerce.number().refine((p) => p === 465 || p === 587),
      user: z.string().min(1),
      pass: z.string().min(1),
      from: z.email(),
      name: z.string().min(1),
    })
    .safeParse({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT || 465,
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
      from: env.SMTP_FROM_EMAIL || env.SMTP_USER,
      name: env.SMTP_FROM_NAME || 'EĞİTİM3D',
    });
  return settings.success ? settings.data : null;
}
export const mailConfigured = () => Boolean(smtpSettings());
export function publicSiteUrl() {
  const u = new URL(process.env.NEXT_PUBLIC_SITE_URL || '');
  if (
    u.protocol !== 'https:' &&
    !(u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname))
  )
    throw new Error('NEXT_PUBLIC_SITE_URL için geçerli HTTPS site adresi gerekiyor.');
  return u.origin;
}
export function activationUrl(origin: string, token: string, type: 'invite' | 'recovery') {
  const url = new URL('/auth/callback', origin);
  url.searchParams.set('token_hash', token);
  url.searchParams.set('type', type);
  url.searchParams.set('next', '/aktivasyon');
  return url.toString();
}
export function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}
export function applicationMail(
  to: string,
  a: { id: string; full_name: string; email: string; school_name: string },
  origin: string,
): MailMessage {
  const link = new URL('/panel/yonetim', origin);
  link.hash = 'basvuru-' + a.id;
  return {
    to,
    subject: 'EĞİTİM3D — Yeni üyelik başvurusu',
    text: `Yeni üyelik başvurusu alındı.\nOkul: ${a.school_name}\nBaşvuran: ${a.full_name}\nE-posta: ${a.email}\nBaşvuruyu inceleyin: ${link}\nKimlik ve okul temsil yetkisini doğruladıktan sonra tek adımda onaylayabilirsiniz.`,
    html: `<h2>Yeni üyelik başvurusu</h2><p>Okul: ${escapeHtml(a.school_name)}<br>Başvuran: ${escapeHtml(a.full_name)}<br>E-posta: ${escapeHtml(a.email)}</p><p><a href="${escapeHtml(link.toString())}">Başvuruyu incele</a></p><p>Kimlik ve okul temsil yetkisini doğruladıktan sonra tek adımda onaylayabilirsiniz.</p>`,
  };
}
export function activationMail(
  to: string,
  a: { full_name: string; school_name: string; invite_username: string },
  link: string,
): MailMessage {
  return {
    to,
    subject: 'EĞİTİM3D — Üyeliğiniz onaylandı, parolanızı belirleyin',
    text: `Sayın ${a.full_name},\n${a.school_name} adına üyelik başvurunuz onaylandı.\nKullanıcı adınız: ${a.invite_username}\nKişisel parolanızı belirleyin: ${link}\nBu bağlantı tek kullanımlıktır. En az 8 karakterlik parolanızı kendiniz belirleyin.`,
    html: `<h2>Üyeliğiniz onaylandı</h2><p>Sayın ${escapeHtml(a.full_name)}, ${escapeHtml(a.school_name)} adına başvurunuz onaylandı.</p><p>Kullanıcı adınız: <strong>${escapeHtml(a.invite_username)}</strong></p><p><a href="${escapeHtml(link)}">Hesabımı etkinleştir ve parolamı belirle</a></p><p>Bu bağlantı tek kullanımlıktır. En az 8 karakterlik kişisel parolanızı kendiniz belirleyin.</p>`,
  };
}
export function requestStatusMail(
  to: string,
  request: { id: string; title: string; tracking: string },
  kind: 'request_received' | 'request_review',
  origin: string,
): MailMessage {
  const heading = kind === 'request_received' ? 'Talebiniz alındı' : 'Talebiniz incelemeye alındı';
  const description =
    kind === 'request_received'
      ? 'Proje ekibi talebinizi inceleyecek. Gelişmeleri panelinizden takip edebilirsiniz.'
      : 'Proje ekibi ihtiyacınızı değerlendiriyor. Gelişmeleri panelinizden takip edebilirsiniz.';
  const link = new URL('/panel/talepler/' + request.id, origin).toString();
  return {
    to,
    subject: `EĞİTİM3D — ${heading} (${request.tracking})`,
    text: `${heading}.\nTalep: ${request.title}\nTakip numaranız: ${request.tracking}\n${description}\nTalebinizi görüntüleyin: ${link}`,
    html: `<h2>${heading}</h2><p>Talep: ${escapeHtml(request.title)}<br>Takip numaranız: <strong>${escapeHtml(request.tracking)}</strong></p><p>${description}</p><p><a href="${escapeHtml(link)}">Talebimi görüntüle</a></p>`,
  };
}
export async function sendMail(message: MailMessage) {
  const cfg = smtpSettings();
  if (!cfg) throw new Error('SMTP henüz yapılandırılmadı.');
  const transport = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    requireTLS: cfg.port === 587,
    auth: {
      user: cfg.user,
      pass: cfg.host === 'smtp.gmail.com' ? cfg.pass.replace(/\s/g, '') : cfg.pass,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  try {
    const result = await transport.sendMail({
      ...message,
      from: { name: cfg.name, address: cfg.from },
    });
    if (!result.accepted?.length || result.rejected?.length)
      throw new Error('SMTP alıcı adresini kabul etmedi.');
  } finally {
    transport.close();
  }
}
