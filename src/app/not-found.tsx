import Link from 'next/link';
export default function Page() {
  return (
    <div className="container empty">
      <h1>Bu sayfa bulunamadı.</h1>
      <p>Bağlantı değişmiş olabilir.</p>
      <Link className="button" href="/">
        Ana sayfaya dön
      </Link>
    </div>
  );
}
