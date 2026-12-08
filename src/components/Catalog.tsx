'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Search, Box, MoveUpRight } from 'lucide-react';
import { Art } from './Art';
import type { Resource } from '@/lib/catalog';
export function Catalog({ resources }: { resources: Resource[] }) {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('');
  const [subject, setSubject] = useState('');
  const filtered = resources.filter(
    (r) =>
      (!level || r.level === level) &&
      (!subject || r.subject === subject) &&
      [r.title, r.outcome, r.description, ...r.tags]
        .join(' ')
        .toLocaleLowerCase('tr')
        .includes(q.toLocaleLowerCase('tr')),
  );
  return (
    <>
      <div className="filters">
        <label className="search-field">
          Materyal veya öğrenme çıktısı ara
          <div className="inline">
            <Search size={19} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Örn. alan, örüntü, molekül…"
            />
          </div>
        </label>
        <label>
          Kademe
          <select value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">Tüm kademeler</option>
            {['Okul öncesi', 'İlkokul', 'Ortaokul', 'Lise'].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label>
          Ders
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">Tüm dersler</option>
            {[...new Set(resources.map((r) => r.subject))].sort().map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="count" aria-live="polite">
        {filtered.length} materyal fikri ve kaynak · Dosya durumları her kartta belirtilir.
      </p>
      <div className="cards">
        {filtered.map((r) => (
          <Link href={'/katalog/' + r.slug} className="resource-card" key={r.slug}>
            <div className="card-image">
              <Art kind={r.kind} />
              <span className="card-badge">
                {r.ready ? 'Dosyalar hazır' : 'Dosya henüz hazırlanmadı'}
              </span>
              <span className="card-corner">
                <Box size={18} />
              </span>
            </div>
            <div className="card-content">
              <div className="card-meta">
                {r.level} · {r.subject}
              </div>
              <h3>{r.title}</h3>
              <p>{r.description}</p>
              <div className="card-bottom">
                <span>{r.grade}</span>
                <span>
                  İncele <MoveUpRight size={14} />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {!filtered.length && <div className="empty">Bu filtrelerle eşleşen kaynak bulunamadı.</div>}
    </>
  );
}
