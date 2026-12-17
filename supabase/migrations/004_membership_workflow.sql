begin;
alter table public.applications
  add column approved_by uuid references public.profiles,
  add column approved_at timestamptz,
  add column approval_token uuid,
  add column approval_started_at timestamptz,
  add column invite_user_id uuid references auth.users,
  add column invite_username text,
  add column invitation_state text not null default 'none' check(invitation_state in ('none','preparing','pending','failed','sent')),
  add column invitation_error text;
alter table public.profiles add column application_id uuid unique references public.applications;
alter table public.invitations add column application_id uuid unique references public.applications;
create table public.mail_jobs(
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications,
  kind text not null check(kind in ('admin_application','member_activation')),
  recipient text not null,
  status text not null default 'pending' check(status in ('pending','processing','failed','sent')),
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  locked_at timestamptz,
  lock_token uuid,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique(application_id,kind,recipient)
);
alter table public.mail_jobs enable row level security;
revoke all on public.mail_jobs from anon,authenticated;
grant select on public.mail_jobs to authenticated;
grant select,insert,update,delete on public.mail_jobs to service_role;
create policy mail_jobs_admin on public.mail_jobs for select to authenticated using(public.current_role()='admin');
create index mail_jobs_due on public.mail_jobs(status,next_attempt_at);

create function public.submit_membership_application(payload jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare aid uuid; recipient_profile profiles;
begin
  perform pg_advisory_xact_lock(hashtextextended(lower(payload->>'email'),0));
  if exists(select 1 from applications where lower(email)=lower(payload->>'email') and created_at>now()-interval '24 hours') then raise exception 'Bu e-posta için son 24 saatte başvuru alındı.';end if;
  insert into applications(school_id,school_name,province,district,level,code,website,email,full_name)
  values((payload->>'school_id')::uuid,payload->>'school_name',payload->>'province',payload->>'district',payload->>'level',nullif(payload->>'code',''),payload->>'website',lower(payload->>'email'),payload->>'full_name') returning id into aid;
  for recipient_profile in select * from profiles where role='admin' and active loop
    insert into mail_jobs(application_id,kind,recipient) values(aid,'admin_application',lower(recipient_profile.email)) on conflict do nothing;
    insert into notifications(user_id,content) values(recipient_profile.id,'Yeni üyelik başvurusu: '||(payload->>'school_name'));
  end loop;
  insert into history(action) values('Üyelik başvurusu alındı: '||aid);
  return aid;
end$$;

create function public.claim_membership_approval(aid uuid, actor_id uuid, selected_school uuid, official_source text) returns jsonb language plpgsql security definer set search_path=public as $$
declare a applications; s schools; t uuid:=gen_random_uuid(); p profiles;
begin
  if not exists(select 1 from profiles where id=actor_id and active and role='admin') then raise exception 'Yönetici yetkisi gerekiyor.';end if;
  select * into a from applications where id=aid for update;
  if a.id is null then raise exception 'Başvuru bulunamadı.';end if;
  if a.status='rejected' then raise exception 'Reddedilmiş başvuru onaylanamaz.';end if;
  if a.status='approved' and a.invite_user_id is not null and exists(select 1 from profiles where id=a.invite_user_id and application_id=a.id) then return jsonb_build_object('claimed',false,'approved',true);end if;
  if a.approval_token is not null and a.approval_started_at>now()-interval '5 minutes' then raise exception 'Başvuru işleniyor. Lütfen bekleyin.';end if;
  if a.school_id is not null and a.school_id<>selected_school then raise exception 'Başvurunun okulunu değiştiremezsiniz.';end if;
  select * into s from schools where id=selected_school;
  if s.id is null then raise exception 'Başvuruyu kayıtlı bir okulla eşleştirin.';end if;
  select * into p from profiles where lower(email)=lower(a.email);
  if p.id is not null and (p.application_id is distinct from a.id or p.role<>'representative' or p.school_id<>s.id or not p.active) then raise exception 'Bu e-posta mevcut bir hesaba bağlı. Mevcut rol ve okul yetkisi değiştirilmedi.';end if;
  if s.verification<>'Doğrulandı' then
    if official_source is null or official_source not like 'https://%' then raise exception 'Okulun resmî doğrulama kaynağını girin.';end if;
    update schools set verification='Doğrulandı',source_url=official_source where id=s.id;
    insert into history(actor,action) values(actor_id,'Okul doğrulandı: '||s.id);
  end if;
  update applications set school_id=s.id,approval_token=t,approval_started_at=now(),invitation_state='preparing',invitation_error=null where id=aid returning * into a;
  return jsonb_build_object('claimed',true,'claim_token',t,'application',to_jsonb(a));
end$$;

create function public.remember_membership_user(aid uuid, token uuid, uid uuid, uname text) returns void language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from applications a join auth.users u on u.id=uid and lower(u.email)=lower(a.email) where a.id=aid and a.approval_token=token and (a.invite_user_id is null or a.invite_user_id=uid)) then raise exception 'Davet hesabı veya işlem kilidi uyuşmuyor.';end if;
  update applications set invite_user_id=uid,invite_username=uname where id=aid and approval_token=token;
end$$;

create function public.prepare_membership_account(aid uuid, token uuid, actor_id uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare a applications; p profiles;
begin
  if not exists(select 1 from profiles where id=actor_id and active and role='admin') then raise exception 'Yönetici yetkisi gerekiyor.';end if;
  select * into a from applications where id=aid and approval_token=token for update;
  if a.id is null or a.invite_user_id is null or a.invite_username is null then raise exception 'Davet hesabı hazırlanmadı veya işlem kilidi değişti.';end if;
  if not exists(select 1 from auth.users where id=a.invite_user_id and lower(email)=lower(a.email)) then raise exception 'Davet e-postası uyuşmuyor.';end if;
  insert into profiles(id,username,email,full_name,role,school_id,active,application_id)
  values(a.invite_user_id,a.invite_username,lower(a.email),a.full_name,'representative',a.school_id,true,a.id) on conflict(id) do nothing;
  select * into p from profiles where id=a.invite_user_id;
  if p.application_id is distinct from a.id or p.role<>'representative' or p.school_id<>a.school_id or not p.active or lower(p.email)<>lower(a.email) then raise exception 'Mevcut üyelik bilgileri uyuşmuyor.';end if;
  update applications set status='approved',approved_by=actor_id,approved_at=now(),approval_token=null,approval_started_at=null,invitation_state='pending',invitation_error=null where id=aid;
  insert into invitations(user_id,invited_by,application_id) values(p.id,actor_id,a.id) on conflict(application_id) do nothing;
  insert into mail_jobs(application_id,kind,recipient) values(a.id,'member_activation',lower(a.email)) on conflict do nothing;
  insert into history(actor,action) values(actor_id,'Başvuru onaylandı ve aktivasyon daveti kuyruğa alındı: '||a.id);
  return jsonb_build_object('approved',true,'username',p.username);
end$$;

create function public.release_membership_approval(aid uuid, token uuid, error_text text) returns void language plpgsql security definer set search_path=public as $$
begin update applications set approval_token=null,approval_started_at=null,invitation_state='failed',invitation_error=left(error_text,500) where id=aid and approval_token=token;end$$;

create function public.reject_membership_application(aid uuid, actor_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare a applications;
begin
 if not exists(select 1 from profiles where id=actor_id and active and role='admin') then raise exception 'Yönetici yetkisi gerekiyor.';end if;
 select * into a from applications where id=aid for update;
 if a.id is null or a.status<>'pending' or (a.approval_token is not null and a.approval_started_at>now()-interval '5 minutes') then raise exception 'Bu başvuru şu anda reddedilemez.';end if;
 update applications set status='rejected',approval_token=null,approval_started_at=null where id=aid;
 insert into history(actor,action) values(actor_id,'Üyelik başvurusu reddedildi: '||aid);
end$$;

create function public.guard_membership_decision() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.status='approved' and not exists(select 1 from profiles where id=new.invite_user_id and application_id=new.id and role='representative' and school_id=new.school_id and lower(email)=lower(new.email) and active) then raise exception 'Başvuruyu tek onay ve davet işlemiyle tamamlayın.';end if;
 if new.status='rejected' and (old.status='approved' or (old.approval_token is not null and old.approval_started_at>now()-interval '5 minutes')) then raise exception 'İşlenen veya onaylanmış başvuru reddedilemez.';end if;
 return new;
end$$;
create trigger membership_decision_guard before update of status on public.applications for each row execute function public.guard_membership_decision();

create function public.claim_mail_jobs(batch_size integer, only_application uuid default null) returns setof public.mail_jobs language plpgsql security definer set search_path=public as $$
begin
 return query with picked as (
 select id from mail_jobs where (only_application is null or application_id=only_application) and attempts<8 and ((status in ('pending','failed') and next_attempt_at<=now()) or (status='processing' and locked_at<now()-interval '5 minutes'))
 order by case kind when 'member_activation' then 0 else 1 end,created_at for update skip locked limit least(greatest(batch_size,1),5)
 ) update mail_jobs m set status='processing',attempts=m.attempts+1,locked_at=now(),lock_token=gen_random_uuid() from picked where m.id=picked.id returning m.*;
end$$;

create function public.finish_mail_job(job_id uuid, token uuid, delivered boolean, error_text text default null) returns void language plpgsql security definer set search_path=public as $$
declare j mail_jobs;
begin
 select * into j from mail_jobs where id=job_id and lock_token=token and status='processing' for update;
 if j.id is null then return;end if;
 update mail_jobs set status=case when delivered then 'sent' else 'failed' end,sent_at=case when delivered then now() else null end,last_error=case when delivered then null else left(error_text,500) end,lock_token=null,locked_at=null,next_attempt_at=now()+make_interval(secs=>least(3600,60*power(2,j.attempts)::integer)) where id=j.id;
 if j.kind='member_activation' then update applications set invitation_state=case when delivered then 'sent' else 'failed' end,invitation_error=case when delivered then null else left(error_text,500) end where id=j.application_id;end if;
end$$;


create function public.retry_membership_mail(aid uuid, actor_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 if not exists(select 1 from profiles where id=actor_id and active and role='admin') then raise exception 'Yönetici yetkisi gerekiyor.';end if;
 update mail_jobs set status='pending',attempts=0,next_attempt_at=now(),last_error=null where application_id=aid and status='failed';
 update applications set invitation_state='pending',invitation_error=null where id=aid and status='approved' and invitation_state='failed';
end$$;

-- All privileged workflow functions are server-only. Browser authority comes from member().
do $$declare f record;begin
 for f in select p.oid::regprocedure signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('submit_membership_application','claim_membership_approval','remember_membership_user','prepare_membership_account','release_membership_approval','reject_membership_application','claim_mail_jobs','finish_mail_job','retry_membership_mail') loop
 execute format('revoke all on function %s from public,anon,authenticated',f.signature);
 execute format('grant execute on function %s to service_role',f.signature);
 end loop;
end$$;
commit;
