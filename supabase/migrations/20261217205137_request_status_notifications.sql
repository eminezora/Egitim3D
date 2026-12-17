begin;
alter table public.mail_jobs alter column application_id drop not null;
alter table public.mail_jobs add column request_id uuid references public.requests on delete cascade;
alter table public.mail_jobs add column target_user_id uuid references public.profiles;
alter table public.mail_jobs drop constraint mail_jobs_kind_check;
alter table public.mail_jobs add constraint mail_jobs_kind_check check(kind in ('admin_application','member_activation','request_received','request_review'));
alter table public.mail_jobs add constraint mail_jobs_subject_check check (
 (kind in ('admin_application','member_activation') and application_id is not null and request_id is null and target_user_id is null)
 or (kind in ('request_received','request_review') and application_id is null and request_id is not null and target_user_id is not null));
create unique index mail_jobs_request_event on public.mail_jobs(request_id,kind,target_user_id) where request_id is not null;

create function public.enqueue_request_notice(rid uuid, event_kind text) returns void language plpgsql security definer set search_path=public as $$
declare r requests; p profiles; jid uuid; notice text;
begin
 if event_kind not in ('request_received','request_review') then raise exception 'Geçersiz talep bildirimi.';end if;
 select * into r from requests where id=rid;
 if r.id is null or r.status='Taslak' then return;end if;
 if event_kind='request_review' and r.status='Gönderildi' then return;end if;
 select * into p from profiles where id=r.created_by and active;
 if p.id is null then return;end if;
 insert into mail_jobs(request_id,target_user_id,kind,recipient) values(r.id,p.id,event_kind,lower(p.email)) on conflict do nothing returning id into jid;
 if jid is not null then
   notice:=case when event_kind='request_received' then 'Talebiniz alındı. Takip numaranız: '||r.tracking||'. Proje ekibi talebinizi inceleyecek. Gelişmeleri panelinizden takip edebilirsiniz.' else 'Talebiniz incelemeye alındı. Takip numaranız: '||r.tracking||'. Proje ekibi ihtiyacınızı değerlendiriyor.' end;
   insert into notifications(user_id,request_id,content) values(p.id,r.id,notice);
 end if;
end$$;
create function public.notify_request_status() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if old.status is distinct from new.status then
   if new.status='Gönderildi' then perform enqueue_request_notice(new.id,'request_received');
   elsif new.status='İncelemede' then perform enqueue_request_notice(new.id,'request_review');end if;
 end if;
 return new;
end$$;
create trigger request_status_notice after update of status on public.requests for each row execute function public.notify_request_status();

-- Suppress the older generic status notice for the owner, who receives the explicit notice instead.
do $patch$
declare definition text; old_text text; new_text text;
begin
 select pg_get_functiondef('public.perform_action(text,jsonb)'::regprocedure) into definition;
 old_text:=$old$'Talebinizde güncelleme: '||op,rid from profiles where active and id<>p.id$old$;
 new_text:=$new$'Talebinizde güncelleme: '||op,rid from profiles where active and id<>p.id and not (op='status' and next_status in ('Gönderildi','İncelemede') and id=(select created_by from requests where id=rid))$new$;
 if position(old_text in definition)=0 then raise exception 'Talep bildirim fonksiyonu beklenen sürümde değil.';end if;
 execute replace(definition,old_text,new_text);
end $patch$;

create function public.claim_request_mail_jobs(rid uuid,batch_size integer default 2) returns setof public.mail_jobs language plpgsql security definer set search_path=public as $$
begin
 return query with picked as (
 select id from mail_jobs where request_id=rid and attempts<8 and ((status in ('pending','failed') and next_attempt_at<=now()) or (status='processing' and locked_at<now()-interval '5 minutes')) order by created_at,kind for update skip locked limit least(greatest(batch_size,1),5)
 ) update mail_jobs m set status='processing',attempts=m.attempts+1,locked_at=now(),lock_token=gen_random_uuid() from picked where m.id=picked.id returning m.*;
end$$;
revoke all on function public.enqueue_request_notice(uuid,text),public.notify_request_status(),public.claim_request_mail_jobs(uuid,integer) from public,anon,authenticated;
grant execute on function public.enqueue_request_notice(uuid,text),public.claim_request_mail_jobs(uuid,integer) to service_role;

-- Existing submitted requests get each applicable acknowledgement once, without changing their stage.
do $$declare r record;begin
 for r in select id,status from requests where status<>'Taslak' loop
   perform enqueue_request_notice(r.id,'request_received');
   if r.status<>'Gönderildi' then perform enqueue_request_notice(r.id,'request_review');end if;
 end loop;
end$$;
commit;
