begin;
-- Keep the existing role, school, ownership and production workflow checks intact.
do $migration$
declare definition text; old_check text; new_check text;
begin
  select pg_get_functiondef('public.perform_action(text,jsonb)'::regprocedure) into definition;
  old_check := $old$if next_status='Gönderildi' and (length(r.title)<5 or exists(select 1 from unnest(array['level','grade','subject','outcome','difficulty','activity','quantity','size','color','accessibility','needed_on','conditions']) k where nullif(btrim(r.details->>k),'') is null) or coalesce((r.details->>'quantity')::integer,0)<1 or (r.details->>'needed_on')::date is null) then raise exception 'Talebin zorunlu alanlarını tamamlayın';end if;$old$;
  new_check := $new$if next_status='Gönderildi' then
     if length(btrim(r.title))<5 or exists(select 1 from unnest(array['grade','subject','difficulty','quantity']) k where nullif(btrim(r.details->>k),'') is null) or coalesce((r.details->>'quantity')::integer,0) not between 1 and 10000 then raise exception 'Başlık, sınıf/yaş grubu, ders veya konu, ihtiyaç açıklaması ve adedi tamamlayın.';end if;
     if nullif(btrim(r.details->>'needed_on'),'') is not null then perform (r.details->>'needed_on')::date;end if;
   end if;$new$;
  if position(old_check in definition)>0 then execute replace(definition,old_check,new_check);
  elsif position(new_check in definition)=0 then raise exception 'Talep gönderim kontrolü beklenen sürümde değil; mevcut fonksiyon değiştirilmedi.';end if;
end $migration$;

create or replace function public.remember_membership_user(aid uuid, token uuid, uid uuid, uname text) returns void language plpgsql security definer set search_path=public as $$
declare a applications; base_name text; candidate text; suffix integer:=1;
begin
  select * into a from applications where id=aid and approval_token=token for update;
  if a.id is null or (a.invite_user_id is not null and a.invite_user_id<>uid) or not exists(select 1 from auth.users u where u.id=uid and lower(u.email)=lower(a.email)) then raise exception 'Davet hesabı veya işlem kilidi uyuşmuyor.';end if;
  if uname is null or uname !~ '^[a-z0-9._-]{3,40}$' then raise exception 'Geçersiz kullanıcı adı.';end if;
  base_name:=rtrim(left(uname,30),'.');
  perform pg_advisory_xact_lock(hashtextextended('membership-username:'||base_name,0));
  candidate:=coalesce(a.invite_username,base_name);
  while exists(select 1 from profiles where username=candidate and id<>uid) or exists(select 1 from applications where invite_username=candidate and id<>aid) loop
    suffix:=suffix+1;
    candidate:=base_name||'.'||suffix;
  end loop;
  update applications set invite_user_id=uid,invite_username=candidate where id=aid and approval_token=token;
end$$;
revoke all on function public.remember_membership_user(uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.remember_membership_user(uuid,uuid,uuid,text) to service_role;

-- Simplify previously generated UUID-suffixed usernames. Account IDs and passwords stay intact.
lock table profiles, applications in share row exclusive mode;
do $rename$
declare p record; base_name text; candidate text; suffix integer;
begin
  for p in select id,username,application_id from profiles where username ~ '\.[0-9a-f]{12}$' order by created_at,id loop
    base_name:=rtrim(left(regexp_replace(p.username,'\.[0-9a-f]{12}$',''),30),'.');
    candidate:=base_name; suffix:=1;
    while exists(select 1 from profiles where username=candidate and id<>p.id) or exists(select 1 from applications where invite_username=candidate and id is distinct from p.application_id) loop
      suffix:=suffix+1; candidate:=base_name||'.'||suffix;
    end loop;
    update profiles set username=candidate where id=p.id;
    update applications set invite_username=candidate where id=p.application_id;
    insert into history(actor,action) values(p.id,'Kullanıcı adı sadeleştirildi: '||candidate);
  end loop;
end $rename$;
commit;
