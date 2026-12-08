import { NextResponse } from 'next/server';
import { member, configured } from '@/lib/supabase';
import { checkOrigin, checked, failure } from '@/lib/http';
import { examples } from '@/lib/catalog';
import { z } from 'zod';
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    if (!configured())
      return NextResponse.json({ error: 'Oturum ve aktif üyelik gerekiyor.' }, { status: 401 });
    const { client } = await member();
    if (!process.env.LLM_API_KEY || !process.env.LLM_MODEL)
      return NextResponse.json({ error: 'Yardımcı henüz yapılandırılmadı' }, { status: 503 });
    const { message } = z
      .object({ message: z.string().trim().min(2).max(4000) })
      .parse(await req.json());
    const { data: quota } = checked(
      await client.rpc('consume_ai', { limit_count: Number(process.env.LLM_DAILY_LIMIT || 20) }),
    );
    if (!quota)
      return NextResponse.json(
        { error: 'İstek sınırına ulaştınız. Biraz bekleyin veya yarın tekrar deneyin.' },
        { status: 429 },
      );
    const { data: resources } = checked(
      await client.from('resources').select('title,slug,outcome').eq('published', true),
    );
    const catalog = [
      ...examples.map((r) => ({
        title: r.title,
        url: '/katalog/' + r.slug,
        outcome: r.outcome,
        available: r.ready,
      })),
      ...(resources || []).map((r) => ({ ...r, url: '/katalog/' + r.slug })),
    ];
    const response = await fetch(
      `${process.env.LLM_BASE_URL || 'https://api.openai.com/v1'}/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.LLM_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.LLM_MODEL,
          max_tokens: 1200,
          messages: [
            {
              role: 'system',
              content:
                'Türkçe EĞİTİM3D yardımcısısın. Talep düzenle, eksik alan öner, tasarım ölçütü ve pilot kontrol listesi taslağı hazırla. İnsan eliyle CAD tasarımı yapılır. Onay, güvenlik, yayın, teslim kararı verme ve değişiklik yaptığını iddia etme. Özel veri isteme. Yalnız aşağıdaki açık kataloğun gerçek bağlantılarını öner; dosyası olmayanları fikir olarak belirt. Katalog: ' +
                JSON.stringify(catalog),
            },
            { role: 'user', content: message },
          ],
        }),
        signal: AbortSignal.timeout(30000),
      },
    );
    if (!response.ok) throw new Error('Yardımcı hizmeti yanıt veremedi.');
    const data = await response.json();
    return NextResponse.json({
      message: data.choices?.[0]?.message?.content || 'Yanıt alınamadı.',
    });
  } catch (e) {
    return failure(e);
  }
}
