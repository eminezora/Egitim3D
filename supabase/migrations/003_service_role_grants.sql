-- BYPASSRLS does not grant table privileges. New Supabase projects may not
-- automatically grant the backend role access to tables created via SQL Editor.
-- Only the server role receives these privileges; visitor/member rules stay intact.
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.schools, public.profiles, public.applications, public.school_checks,
  public.requests, public.tasks, public.files, public.versions,
  public.reviews, public.comments, public.history, public.notifications,
  public.resources, public.resource_assets, public.ai_usage,
  public.invitations, public.rate_limits
to service_role;
grant usage, select on sequence public.tracking_seq to service_role;
