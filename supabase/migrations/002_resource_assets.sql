create table public.resource_assets(resource_id uuid not null references public.resources on delete cascade,file_id uuid not null references public.files,name text not null,kind text not null,primary key(resource_id,file_id));
alter table public.resource_assets enable row level security;
create policy published_assets on public.resource_assets for select using(exists(select 1 from public.resources where id=resource_id and published));
grant select on public.resource_assets to anon,authenticated;
-- Defense in depth for callers invoking RPC directly instead of the web API.
alter table public.requests add constraint valid_title check(length(title) between 5 and 200);
alter table public.requests add constraint valid_status check(status in ('Taslak','Gönderildi','İncelemede','Tasarım ekibine atandı','Model hazırlanıyor','Prototip hazır','Sınıfta deneniyor','Revizyonda','Onaylandı','Teslime hazır','Teslim edildi'));
create unique index profiles_email_unique on public.profiles(lower(email));
create table public.rate_limits(key text primary key, window_start timestamptz not null default now(), count integer not null default 1);
alter table public.rate_limits enable row level security;
create function public.consume_public_limit(rate_key text, max_count integer, seconds integer) returns boolean language plpgsql security definer set search_path=public as $$declare c integer;begin insert into rate_limits(key) values(rate_key) on conflict(key) do update set count=case when rate_limits.window_start<now()-make_interval(secs=>seconds) then 1 else rate_limits.count+1 end,window_start=case when rate_limits.window_start<now()-make_interval(secs=>seconds) then now() else rate_limits.window_start end returning count into c;return c<=max_count;end$$;
revoke all on function public.consume_public_limit(text,integer,integer) from public,anon,authenticated;
grant execute on function public.consume_public_limit(text,integer,integer) to service_role;
-- Supabase projects may have permissive default table grants; mutations stay RPC-only.
revoke insert,update,delete,truncate,references,trigger on all tables in schema public from anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('private-images','private-images',false,10485760,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
