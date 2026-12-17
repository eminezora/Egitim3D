export function llmSettings(env: Record<string, string | undefined> = process.env) {
  const key = env.LLM_API_KEY?.trim();
  const model = env.LLM_MODEL?.trim();
  if (!key || !model)
    throw new Error(
      'YZ desteği henüz yapılandırılmadı. Yönetici LLM_API_KEY ve LLM_MODEL ayarlarını tamamlamalı.',
    );
  const base = new URL((env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''));
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash)
    throw new Error('LLM_BASE_URL geçerli bir HTTPS API adresi olmalıdır.');
  const evren = base.hostname === 'evren-llmapi.ssyz.org.tr';
  if (key.startsWith('evren_') && !evren)
    throw new Error(
      'Evren anahtarı için LLM_BASE_URL https://evren-llmapi.ssyz.org.tr/v1 olmalıdır.',
    );
  return {
    key,
    model,
    endpoint: base.toString().replace(/\/$/, '') + '/chat/completions',
    evren,
    outputLimit:
      base.hostname === 'api.openai.com' ? { max_completion_tokens: 4096 } : { max_tokens: 4096 },
  };
}
export function llmServiceError(code: string | undefined, status: number) {
  if (code === 'terms_not_accepted')
    return 'Evren kullanım şartları hesap sahibi tarafından henüz kabul edilmemiş. Evren Test Alanı üzerinden metni inceleyip kabul edin.';
  if (status === 401)
    return 'YZ API anahtarı doğrulanamadı. Yönetici LLM_API_KEY ayarını kontrol etmeli.';
  if (status === 402) return 'YZ sağlayıcısındaki kullanım kredisi yetersiz.';
  if (status === 403 || status === 404)
    return 'YZ modeline erişilemiyor. Yönetici anahtarın model izinlerini ve LLM_MODEL ayarını kontrol etmeli.';
  if (status === 429 || status === 503)
    return 'YZ hizmeti şu anda yoğun veya kullanım sınırına ulaşıldı. Bir süre sonra tekrar deneyin.';
  return 'YZ hizmeti yanıt veremedi. Yönetici API adresi, model ve kullanım ayarlarını kontrol etmeli.';
}
