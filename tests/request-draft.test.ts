import test from 'node:test';
import assert from 'node:assert/strict';
import { fillEmptyRequestFields, requestSuggestionSchema } from '../src/lib/request-draft';
const suggestion = {
  title: 'Geometrik şekilleri eşleştirme materyali',
  level: 'Okul öncesi',
  grade: '5 yaş',
  subject: 'Matematik',
  outcome: 'Şekilleri özelliklerine göre eşleştirir.',
  difficulty: 'Şekillerin ayrımında destek ihtiyacı öğretmence doğrulanmalıdır.',
  activity: 'Çocuklar büyük şekilleri eşleriyle birleştirir.',
};
test('YZ önerileri yalnızca izin verilen metin alanlarını içerir; tarih, okul ve onay enjekte edilemez', () => {
  const parsed = requestSuggestionSchema.parse({
    ...suggestion,
    needed_on: '2026-01-01',
    school_id: 'başka-okul',
    status: 'Gönderildi',
    quantity: 100,
  });
  assert.deepEqual(Object.keys(parsed).sort(), Object.keys(suggestion).sort());
  assert.throws(() => requestSuggestionSchema.parse({ ...suggestion, level: 'Uydurma kademe' }));
  assert.throws(() => requestSuggestionSchema.parse({ ...suggestion, activity: 'x'.repeat(2001) }));
});
test('Öğretmen onayıyla öneriler boş alanlara eklenir, mevcut yazılar ve üretim bilgileri korunur', () => {
  const current = {
    title: 'Öğretmenin kendi başlığı',
    level: '',
    quantity: '3',
    grade: '4 yaş',
    activity: '   ',
    needed_on: '2027-02-01',
  };
  const result = fillEmptyRequestFields(current, requestSuggestionSchema.parse(suggestion));
  assert.equal(result.title, current.title);
  assert.equal(result.grade, '4 yaş');
  assert.equal(result.level, 'Okul öncesi');
  assert.equal(result.activity, suggestion.activity);
  assert.equal(result.quantity, '3');
  assert.equal(result.needed_on, current.needed_on);
  assert.equal(current.activity, '   ');
});

test('Evren anahtarı yanlış sağlayıcıya gönderilmez; çıktı parametresi sağlayıcıyla uyumludur', async () => {
  const { llmSettings, llmServiceError } = await import('../src/lib/llm');
  assert.throws(
    () => llmSettings({ LLM_API_KEY: 'evren_llm_test', LLM_MODEL: 'gemma-4-31b' }),
    /Evren anahtarı/,
  );
  const evren = llmSettings({
    LLM_API_KEY: 'evren_llm_test',
    LLM_MODEL: 'gemma-4-31b',
    LLM_BASE_URL: 'https://evren-llmapi.ssyz.org.tr/v1/',
  });
  assert.equal(evren.endpoint, 'https://evren-llmapi.ssyz.org.tr/v1/chat/completions');
  assert.deepEqual(evren.outputLimit, { max_tokens: 4096 });
  const openai = llmSettings({ LLM_API_KEY: 'test', LLM_MODEL: 'gpt-5.4-mini' });
  assert.deepEqual(openai.outputLimit, { max_completion_tokens: 4096 });
  assert.throws(
    () =>
      llmSettings({
        LLM_API_KEY: 'test',
        LLM_MODEL: 'test',
        LLM_BASE_URL: 'http://example.com/v1',
      }),
    /HTTPS/,
  );
  assert.match(llmServiceError('terms_not_accepted', 403), /hesap sahibi/);
});
