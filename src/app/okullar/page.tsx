import { Schools } from '@/components/Schools';
import initial from '@/lib/schools.json';
import { configured, db } from '@/lib/supabase';
export const dynamic = 'force-dynamic';
export default async function Page() {
  let schools = initial;
  if (configured()) {
    const client = await db();
    const { data, error } = await client.from('schools').select('*').order('name');
    if (error) throw new Error(error.message);
    schools = data || [];
  }
  return (
    <>
      <div className="page-intro">
        <div className="eyebrow">AHMETLİ, MANİSA</div>
        <h1>Okullarımız</h1>
        <p>
          Birlikte üretmenin ilk adımı, birbirimizi tanımak. Okulunuzu bulun; yetkili temsilci
          olarak iş birliğine katılın.
        </p>
      </div>
      <div className="container">
        <Schools schools={schools} />
      </div>
    </>
  );
}
