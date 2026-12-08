'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container">
      <div className="alert error">
        <h2>Sayfa şu anda yüklenemedi.</h2>
        <p>Bağlantıyı ve Supabase kurulumunu kontrol edip tekrar deneyin.</p>
        <button className="button" onClick={reset}>
          Tekrar dene
        </button>
      </div>
    </div>
  );
}
