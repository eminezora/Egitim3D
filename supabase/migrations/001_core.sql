create extension if not exists pgcrypto;
create table public.schools(id uuid primary key default gen_random_uuid(), code text unique check(code ~ '^[0-9]{6}$'), name text not null, level text not null, province text not null default 'Manisa', district text not null default 'Ahmetli', source_url text, verification text not null default 'Teyit bekliyor', aliases text[] not null default '{}');
create table public.profiles(id uuid primary key references auth.users on delete cascade, username text unique not null check(username ~ '^[a-z0-9._-]{3,40}$'), email text not null, full_name text not null, role text not null check(role in ('admin','teacher','student','representative')), school_id uuid references public.schools, active boolean not null default true, created_at timestamptz default now(), check(role <> 'representative' or school_id is not null));
create table public.applications(id uuid primary key default gen_random_uuid(), school_id uuid references public.schools, school_name text not null, province text not null, district text not null, level text not null, code text, website text not null, email text not null, full_name text not null, status text not null default 'pending' check(status in ('pending','approved','rejected')), created_at timestamptz default now());
create table public.school_checks(id uuid primary key default gen_random_uuid(), name text unique not null, note text not null default 'Kurum kodu ve güncel durum teyidi bekliyor', resolved_school_id uuid references public.schools);
create sequence public.tracking_seq;
create table public.requests(id uuid primary key default gen_random_uuid(), tracking text unique not null default ('E3D-'||lpad(nextval('public.tracking_seq')::text,6,'0')), school_id uuid not null references public.schools, created_by uuid not null references public.profiles, title text not null, details jsonb not null default '{}', status text not null default 'Taslak', created_at timestamptz default now(), updated_at timestamptz default now(), delivered_sets integer, delivered_on date);
create table public.tasks(id uuid primary key default gen_random_uuid(), request_id uuid not null references public.requests, assigned_to uuid not null references public.profiles, assigned_by uuid not null references public.profiles, brief text not null, created_at timestamptz default now());
create table public.files(id uuid primary key default gen_random_uuid(), request_id uuid not null references public.requests, uploaded_by uuid not null references public.profiles, path text unique not null, name text not null, mime text not null, bytes integer not null check(bytes>0 and bytes<=52428800), kind text not null check(kind in ('image','model','h5p')), verified boolean not null default false, created_at timestamptz default now());
create table public.versions(id uuid primary key default gen_random_uuid(), request_id uuid not null references public.requests, number integer not null, file_id uuid not null references public.files, notes text not null, print_settings text not null, duration_minutes integer not null check(duration_minutes>0), filament_grams numeric not null check(filament_grams>0), created_by uuid not null references public.profiles, created_at timestamptz default now(), unique(request_id,number));
create table public.reviews(id uuid primary key default gen_random_uuid(), request_id uuid not null references public.requests, version_id uuid references public.versions, created_by uuid not null references public.profiles, kind text not null check(kind in ('safety','pilot')), content text not null, checks jsonb default '{}', created_at timestamptz default now());
create table public.comments(id uuid primary key default gen_random_uuid(), request_id uuid not null references public.requests, created_by uuid not null references public.profiles, internal boolean not null default false, content text not null, created_at timestamptz default now());
create table public.history(id uuid primary key default gen_random_uuid(), request_id uuid references public.requests, actor uuid references public.profiles, action text not null, created_at timestamptz default now());
create table public.notifications(id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles, content text not null, request_id uuid references public.requests, read_at timestamptz, created_at timestamptz default now());
create table public.resources(id uuid primary key default gen_random_uuid(), slug text unique not null, title text not null, level text not null, subject text not null, grade text not null, outcome text not null, description text not null, tags text[] not null default '{}', kind text not null default 'area', version_id uuid references public.versions, metadata jsonb not null, published boolean not null default false, approved_by uuid not null references public.profiles, created_at timestamptz default now());
create table public.ai_usage(user_id uuid not null references public.profiles, day date not null default current_date, count integer not null default 0, last_at timestamptz not null default now(), primary key(user_id,day));
create table public.invitations(id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles, invited_by uuid not null references public.profiles, created_at timestamptz default now());
create index requests_school on public.requests(school_id);
create index tasks_user on public.tasks(assigned_to,request_id);
create index history_request on public.history(request_id,created_at);
create function public.current_role() returns text language sql stable security definer set search_path=public as $$select role from profiles where id=auth.uid() and active$$;
create function public.staff() returns boolean language sql stable security definer set search_path=public as $$select coalesce(public.current_role() in ('admin','teacher'),false)$$;
create function public.can_read_request(rid uuid) returns boolean language sql stable security definer set search_path=public as $$select exists(select 1 from requests r join profiles p on p.id=auth.uid() and p.active where r.id=rid and (p.role in ('admin','teacher') or (p.role='representative' and p.school_id=r.school_id) or (p.role='student' and exists(select 1 from tasks t where t.request_id=r.id and t.assigned_to=p.id))))$$;
create function public.can_edit_design(rid uuid) returns boolean language sql stable security definer set search_path=public as $$select public.can_read_request(rid) and public.current_role() in ('admin','teacher','student')$$;
-- No direct application writes: the server validates and rate-limits public applications.
do $$declare t text;begin foreach t in array array['schools','profiles','applications','school_checks','requests','tasks','files','versions','reviews','comments','history','notifications','resources','ai_usage','invitations'] loop execute format('alter table public.%I enable row level security',t);end loop;end$$;
create policy schools_read on public.schools for select using(true);
create policy profiles_read on public.profiles for select to authenticated using(id=auth.uid() or public.staff());
create policy applications_admin on public.applications for select to authenticated using(public.current_role()='admin');
create policy checks_admin on public.school_checks for select to authenticated using(public.current_role()='admin');
create policy requests_read on public.requests for select to authenticated using(public.can_read_request(id));
create policy tasks_read on public.tasks for select to authenticated using(public.can_read_request(request_id) and (public.staff() or assigned_to=auth.uid()));
create policy files_read on public.files for select to authenticated using(public.can_read_request(request_id));
create policy versions_read on public.versions for select to authenticated using(public.can_read_request(request_id));
create policy reviews_read on public.reviews for select to authenticated using(public.can_read_request(request_id));
create policy comments_read on public.comments for select to authenticated using(public.can_read_request(request_id) and (not internal or public.current_role() in ('teacher','admin','student')));
create policy history_read on public.history for select to authenticated using((request_id is not null and public.can_read_request(request_id)) or public.current_role()='admin');
create policy notifications_read on public.notifications for select to authenticated using(user_id=auth.uid() and public.current_role() is not null);
create policy resources_read on public.resources for select using(published or public.staff());
create policy invites_read on public.invitations for select to authenticated using(public.current_role()='admin');
-- Every business write goes through this transaction and derives identity from auth.uid().
create function public.perform_action(op text, payload jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare p profiles; r requests; rid uuid; vid uuid; fid uuid; next_status text; v jsonb; resource_id uuid; school_uuid uuid; current_status text; target profiles;
begin
 select * into p from profiles where id=auth.uid() and active;
 if p.id is null then raise exception 'Aktif üyelik gerekiyor';end if;
 if op='request' then
  if p.role not in ('representative','teacher','admin') then raise exception 'Yetkisiz';end if;
  school_uuid:=p.school_id;
  if p.role in ('teacher','admin') then school_uuid:=coalesce((payload->>'school_id')::uuid,p.school_id);end if;
  if school_uuid is null then raise exception 'Okul seçin';end if;
  insert into requests(school_id,created_by,title,details) values(school_uuid,p.id,payload->>'title',payload->'details') returning id into rid;
 elsif op in ('school','resolve_school','approve_application','revoke','notify_read','unpublish') then
  if op='notify_read' then update notifications set read_at=now() where id=(payload->>'id')::uuid and user_id=p.id;return '{}'::jsonb;end if;
  if p.role<>'admin' then raise exception 'Yönetici yetkisi gerekiyor';end if;
  if op='school' then
   insert into schools(code,name,level,province,district,source_url,verification) values(payload->>'code',payload->>'name',payload->>'level',payload->>'province',payload->>'district',payload->>'source_url','Doğrulandı') returning id into school_uuid;
  elsif op='resolve_school' then
   school_uuid:=(payload->>'school_id')::uuid;
   update schools set aliases=array_append(aliases,(select name from school_checks where id=(payload->>'id')::uuid)) where id=school_uuid;
   update school_checks set resolved_school_id=school_uuid where id=(payload->>'id')::uuid;
  elsif op='approve_application' then update applications set status=payload->>'status' where id=(payload->>'id')::uuid;
  elsif op='unpublish' then update resources set published=false where id=(payload->>'id')::uuid;
  elsif op='revoke' then
   if (payload->>'id')::uuid=p.id then raise exception 'Kendi üyeliğinizi iptal edemezsiniz';end if;
   update profiles set active=false where id=(payload->>'id')::uuid;
  end if;
  insert into history(actor,action) values(p.id,op||' '||coalesce(payload->>'id',school_uuid::text,''));return jsonb_build_object('id',school_uuid);
 else
  rid:=(payload->>'request_id')::uuid;
  if not can_read_request(rid) then raise exception 'Talebe erişim yok';end if;
  select * into r from requests where id=rid for update;
  if op='save' then
   if r.status<>'Taslak' or not (r.created_by=p.id or staff()) then raise exception 'Taslak değiştirilemez';end if;
   update requests set title=payload->>'title',details=payload->'details' where id=rid;
  elsif op='status' then
   next_status:=payload->>'status';current_status:=r.status;
   if p.role='representative' then
    if not(current_status='Taslak' and next_status='Gönderildi') then raise exception 'Geçiş yetkisi yok';end if;
   elsif p.role='student' then
    if not(current_status in ('Tasarım ekibine atandı','Revizyonda') and next_status='Model hazırlanıyor') then raise exception 'Geçiş yetkisi yok';end if;
   elsif not ((current_status='Taslak' and next_status='Gönderildi') or (current_status='Gönderildi' and next_status='İncelemede') or (current_status='İncelemede' and next_status='Tasarım ekibine atandı') or (current_status='Tasarım ekibine atandı' and next_status='Model hazırlanıyor') or (current_status='Model hazırlanıyor' and next_status='Prototip hazır') or (current_status='Prototip hazır' and next_status in ('Sınıfta deneniyor','Revizyonda')) or (current_status='Sınıfta deneniyor' and next_status in ('Revizyonda','Onaylandı')) or (current_status='Revizyonda' and next_status='Model hazırlanıyor') or (current_status='Onaylandı' and next_status='Teslime hazır') or (current_status='Teslime hazır' and next_status='Teslim edildi')) then raise exception 'Geçersiz durum geçişi';end if;
   if next_status='Gönderildi' and (length(r.title)<5 or exists(select 1 from unnest(array['level','grade','subject','outcome','difficulty','activity','quantity','size','color','accessibility','needed_on','conditions']) k where nullif(btrim(r.details->>k),'') is null) or coalesce((r.details->>'quantity')::integer,0)<1 or (r.details->>'needed_on')::date is null) then raise exception 'Talebin zorunlu alanlarını tamamlayın';end if;
   if next_status='Tasarım ekibine atandı' and not exists(select 1 from tasks where request_id=rid) then raise exception 'Önce görev atayın';end if;
   if next_status='Prototip hazır' and not exists(select 1 from versions where request_id=rid) then raise exception 'Model sürümü gerekiyor';end if;
   if next_status='Onaylandı' and (not exists(select 1 from reviews where request_id=rid and kind='safety' and checks @> '{"safe":true,"age":true,"dimensions":true,"function":true}') or not exists(select 1 from reviews where request_id=rid and kind='pilot')) then raise exception 'Güvenlik kontrolü ve pilot geri bildirimi gerekiyor';end if;
   if next_status='Teslim edildi' and (coalesce((payload->>'sets')::integer,0)<1 or payload->>'date' is null) then raise exception 'Teslim adedi ve tarihi gerekiyor';end if;
   update requests set status=next_status,delivered_sets=case when next_status='Teslim edildi' then (payload->>'sets')::integer else delivered_sets end,delivered_on=case when next_status='Teslim edildi' then (payload->>'date')::date else delivered_on end where id=rid;
  elsif op='assign' then
   if not staff() then raise exception 'Yetkisiz';end if;
   select * into target from profiles where id=(payload->>'assigned_to')::uuid and active and role in ('student','teacher');
   if target.id is null then raise exception 'Aktif tasarımcı seçin';end if;
   insert into tasks(request_id,assigned_to,assigned_by,brief) values(rid,target.id,p.id,payload->>'brief');
  elsif op='comment' then
   if coalesce((payload->>'internal')::boolean,false) and p.role='representative' then raise exception 'Kurum içi yorum yetkisi yok';end if;
   insert into comments(request_id,created_by,internal,content) values(rid,p.id,coalesce((payload->>'internal')::boolean,false),payload->>'content');
  elsif op='review' then
   if payload->>'kind'='safety' and not staff() then raise exception 'Yetkisiz';end if;
   if p.role='student' then raise exception 'Değerlendirme yetkisi yok';end if;
   vid:=(payload->>'version_id')::uuid;
   if vid is not null and not exists(select 1 from versions where id=vid and request_id=rid) then raise exception 'Geçersiz sürüm';end if;
   insert into reviews(request_id,version_id,created_by,kind,content,checks) values(rid,vid,p.id,payload->>'kind',payload->>'content',coalesce(payload->'checks','{}'));
  elsif op='version' then
   if not can_edit_design(rid) then raise exception 'Yetkisiz';end if;
   fid:=(payload->>'file_id')::uuid;
   if not exists(select 1 from files where id=fid and request_id=rid and verified and kind='model') then raise exception 'Doğrulanmış model dosyası gerekiyor';end if;
   insert into versions(request_id,number,file_id,notes,print_settings,duration_minutes,filament_grams,created_by) values(rid,coalesce((select max(number)+1 from versions where request_id=rid),1),fid,payload->>'notes',payload->>'print_settings',(payload->>'duration_minutes')::integer,(payload->>'filament_grams')::numeric,p.id) returning id into vid;
  elsif op='publish' then
   if not staff() or r.status not in ('Onaylandı','Teslime hazır','Teslim edildi') then raise exception 'Onaylı talep ve öğretmen yetkisi gerekiyor';end if;
   vid:=(payload->>'version_id')::uuid;
   if not exists(select 1 from versions where id=vid and request_id=rid) then raise exception 'Geçersiz sürüm';end if;
   if not exists(select 1 from reviews where request_id=rid and version_id=vid and kind='safety' and checks @> '{"safe":true,"age":true,"dimensions":true,"function":true}') then raise exception 'Yayımlanacak sürüm için güvenlik değerlendirmesi gerekiyor';end if;
   if payload->>'rights_confirmed'<>'true' or payload->>'license' not in ('CC BY 4.0','CC BY-SA 4.0','CC0 1.0') then raise exception 'Yayın hakları ve lisans teyidi gerekiyor';end if;
   insert into resources(slug,title,level,subject,grade,outcome,description,version_id,metadata,published,approved_by) values('materyal-'||vid::text,r.title,r.details->>'level',r.details->>'subject',r.details->>'grade',r.details->>'outcome',r.details->>'activity',vid,payload,true,p.id) returning id into resource_id;
   if payload ? 'assets' then
    for v in select value from jsonb_array_elements(payload->'assets') loop
     fid:=(v#>>'{}')::uuid;
     if not exists(select 1 from files where id=fid and request_id=rid and verified and kind in ('model','h5p')) then raise exception 'Geçersiz ek dosya';end if;
     insert into resource_assets(resource_id,file_id,name,kind) select resource_id,id,name,kind from files where id=fid;
    end loop;
   end if;
  else raise exception 'Bilinmeyen işlem';end if;
 end if;
 update requests set updated_at=now() where id=rid;
 insert into history(request_id,actor,action) values(rid,p.id,op||case when op='status' then ': '||next_status else '' end);
 insert into notifications(user_id,content,request_id) select distinct id,'Talebinizde güncelleme: '||op,rid from profiles where active and id<>p.id and ((role='representative' and school_id=(select school_id from requests where id=rid)) or id in (select assigned_to from tasks where request_id=rid));
 return jsonb_build_object('id',rid,'version_id',vid,'resource_id',resource_id);
end$$;
revoke all on function public.perform_action(text,jsonb) from public, anon;
grant execute on function public.perform_action(text,jsonb) to authenticated;
create function public.consume_ai(limit_count integer) returns boolean language plpgsql security definer set search_path=public as $$declare used integer;begin if public.current_role() is null then return false;end if;insert into ai_usage(user_id,count) values(auth.uid(),1) on conflict(user_id,day) do update set count=ai_usage.count+1,last_at=now() where ai_usage.count<least(limit_count,100) and ai_usage.last_at<now()-interval '5 seconds' returning count into used;return used is not null;end$$;
revoke all on function public.consume_ai(integer) from public,anon;
grant execute on function public.consume_ai(integer) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('private','private',false,52428800,array['image/jpeg','image/png','image/webp','application/octet-stream','model/stl','model/3mf','application/zip','application/step']) on conflict(id) do nothing;
-- No client insert/read policy on storage: only server-issued signed URLs after authorization.
revoke all on all tables in schema public from anon;
grant select on public.schools,public.resources to anon;
grant select on all tables in schema public to authenticated;
create function public.reserve_file(rid uuid,file_name text,mime_type text,byte_count integer,file_kind text) returns uuid language plpgsql security definer set search_path=public as $$declare fid uuid:=gen_random_uuid();p profiles;begin
 select * into p from profiles where id=auth.uid() and active;
 if p.id is null or not can_read_request(rid) then raise exception 'Yetkisiz';end if;
 perform 1 from requests where id=rid for update;
 if file_kind='image' then
  if p.role='student' or byte_count>10485760 or mime_type not in ('image/jpeg','image/png','image/webp') then raise exception 'Geçersiz görsel';end if;
  if (select count(*) from files where request_id=rid and kind='image')>=5 then raise exception 'En fazla 5 görsel yüklenebilir';end if;
 elsif file_kind in ('model','h5p') then
  if not can_edit_design(rid) or byte_count>52428800 or (file_kind='h5p' and not staff()) then raise exception 'Yetkisiz';end if;
 else raise exception 'Geçersiz tür';end if;
 insert into files(id,request_id,uploaded_by,path,name,mime,bytes,kind) values(fid,rid,p.id,rid::text||'/'||fid::text||'/'||regexp_replace(file_name,'[^a-zA-Z0-9._-]','_','g'),file_name,mime_type,byte_count,file_kind);
 insert into history(request_id,actor,action) values(rid,p.id,'Dosya yükleme yetkisi verildi: '||file_name);
 return fid;end$$;
revoke all on function public.reserve_file(uuid,text,text,integer,text) from public,anon;
grant execute on function public.reserve_file(uuid,text,text,integer,text) to authenticated;
create function public.verify_school(sid uuid, source text) returns void language plpgsql security definer set search_path=public as $$begin if public.current_role()<>'admin' or public.current_role() is null then raise exception 'Yetkisiz';end if;if source not like 'https://%' then raise exception 'Resmi kaynak adresi gerekiyor';end if;update schools set verification='Doğrulandı',source_url=source where id=sid;insert into history(actor,action) values(auth.uid(),'Okul doğrulandı: '||sid);end$$;
revoke all on function public.verify_school(uuid,text) from public,anon;
grant execute on function public.verify_school(uuid,text) to authenticated;
create function public.change_membership(target uuid,new_role text,new_school uuid) returns void language plpgsql security definer set search_path=public as $$begin
 if public.current_role() is null or public.current_role()<>'admin' or target=auth.uid() then raise exception 'Yetkisiz / kendi rolünüz değiştirilemez';end if;
 if new_role='representative' and not exists(select 1 from schools where id=new_school and verification='Doğrulandı') then raise exception 'Doğrulanmış okul gerekiyor';end if;
 update profiles set role=new_role,school_id=new_school where id=target and active;
 insert into history(actor,action) values(auth.uid(),'Üyelik değişti: '||target||' / '||new_role);
end$$;
revoke all on function public.change_membership(uuid,text,uuid) from public,anon;
grant execute on function public.change_membership(uuid,text,uuid) to authenticated;
