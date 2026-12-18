// Official pages matched to school names on MEB sites, checked 18 December 2026.
export const officialSchoolSites: Record<string, string> = {
  '971906': 'https://ahmetlianaokulu.meb.k12.tr/',
  '758715': 'https://ahmetliaihlisesi.meb.k12.tr/',
  '749080': 'https://ahmetliimamhatip.meb.k12.tr/',
  '869688': 'https://ahmetlimeslekiveteknikanadolu.meb.k12.tr/',
  '730367': 'https://ahmetlialtieylulortaokulu.meb.k12.tr/',
};
export function schoolLink(code: string, source?: string) {
  if (source && /^https:\/\/[^/]+\.meb\.k12\.tr(?:\/|$)/i.test(source))
    return { href: source, label: 'Resmî okul sitesi' };
  if (officialSchoolSites[code])
    return { href: officialSchoolSites[code], label: 'Resmî okul sitesi' };
  return { href: 'https://www.meb.gov.tr/baglantilar/okullar/', label: 'MEB okul rehberi' };
}
