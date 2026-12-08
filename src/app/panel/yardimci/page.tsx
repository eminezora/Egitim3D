import { Assistant } from '@/components/Assistant';
import { member, configured } from '@/lib/supabase';
export default async function Page() {
  if (!configured()) return null;
  await member();
  return (
    <>
      <h1>Birlikte düşünelim.</h1>
      <Assistant enabled={!!process.env.LLM_API_KEY && !!process.env.LLM_MODEL} />
    </>
  );
}
