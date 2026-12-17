import { z } from 'zod';
export const requestFieldLabels: Record<string, string> = {
  title: 'Talep başlığı',
  level: 'Kademe',
  grade: 'Sınıf / yaş grubu',
  subject: 'Ders veya öğrenme alanı',
  outcome: 'Öğrenme çıktısı veya konu',
  difficulty: 'Öğrencilerin zorlandığı nokta',
  activity: 'Sınıf etkinliği',
  quantity: 'Set / adet',
  size: 'Yaklaşık boyut',
  color: 'Renk gereksinimi',
  accessibility: 'Erişilebilirlik gereksinimi',
  needed_on: 'İstenen tarih',
  conditions: 'Kullanım koşulları',
};
const suggestionText = z.string().trim().max(2000);
export const requestSuggestionSchema = z.object({
  title: z.string().trim().max(200),
  level: z.enum(['', 'Okul öncesi', 'İlkokul', 'Ortaokul', 'Lise']),
  grade: suggestionText,
  subject: suggestionText,
  outcome: suggestionText,
  difficulty: suggestionText,
  activity: suggestionText,
});
export type RequestSuggestion = z.infer<typeof requestSuggestionSchema>;
export function fillEmptyRequestFields(
  current: Record<string, string>,
  suggestions: RequestSuggestion,
) {
  const next = { ...current };
  for (const [key, value] of Object.entries(suggestions)) {
    if (!next[key]?.trim() && value) next[key] = value;
  }
  return next;
}
