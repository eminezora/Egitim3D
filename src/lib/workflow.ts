export const statuses = [
  'Taslak',
  'Gönderildi',
  'İncelemede',
  'Tasarım ekibine atandı',
  'Model hazırlanıyor',
  'Prototip hazır',
  'Sınıfta deneniyor',
  'Revizyonda',
  'Onaylandı',
  'Teslime hazır',
  'Teslim edildi',
] as const;
export const roles = {
  admin: 'Yönetici',
  teacher: 'Proje öğretmeni',
  student: 'Öğrenci tasarımcı',
  representative: 'Okul temsilcisi',
} as const;
export type Role = keyof typeof roles;
export function canTransition(from: string, to: string, role: Role) {
  if (role === 'representative') return from === 'Taslak' && to === 'Gönderildi';
  if (role === 'student')
    return (
      (from === 'Tasarım ekibine atandı' || from === 'Revizyonda') && to === 'Model hazırlanıyor'
    );
  const edges: Record<string, string[]> = {
    Gönderildi: ['İncelemede'],
    İncelemede: ['Tasarım ekibine atandı'],
    'Tasarım ekibine atandı': ['Model hazırlanıyor'],
    'Model hazırlanıyor': ['Prototip hazır'],
    'Prototip hazır': ['Sınıfta deneniyor', 'Revizyonda'],
    'Sınıfta deneniyor': ['Revizyonda', 'Onaylandı'],
    Revizyonda: ['Model hazırlanıyor'],
    Onaylandı: ['Teslime hazır'],
    'Teslime hazır': ['Teslim edildi'],
  };
  return (role === 'teacher' || role === 'admin') && !!edges[from]?.includes(to);
}
export function imageType(bytes: Uint8Array) {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => bytes[i] === b)) return 'image/png';
  if (
    new TextDecoder().decode(bytes.slice(0, 4)) === 'RIFF' &&
    new TextDecoder().decode(bytes.slice(8, 12)) === 'WEBP'
  )
    return 'image/webp';
  return null;
}
