begin;

-- Tenant-scoped service writes now run as towerflow_client. These helpers let
-- RLS policies evaluate org membership without depending on the caller's own
-- restricted membership visibility.
create or replace function private.shares_org(u uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from private.memberships a
    join private.memberships b on b.org_id = a.org_id
    where a.user_id = u and b.user_id = private.uid()
  )
$$;

create or replace function private.camera_manage(cam uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from public.cameras c
    where c.id = cam and private.can(c.org_id,'manage')
  )
$$;

create or replace function private.camera_session_access(sess uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from private.camera_sessions s
    join public.cameras c on c.id = s.camera_id
    where s.id = sess and (s.user_id = private.uid() or private.can(c.org_id,'manage'))
  )
$$;

-- Minimal lookup/lock helpers so tenant code never needs broad privileges on
-- private identity tables or on organizations.
drop function if exists private.user_by_email(text);
create or replace function private.user_by_email(o uuid,e text) returns table(id uuid, email text, name text)
language plpgsql stable security definer set search_path='' as $$
begin
  if not private.can(o,'manage') then
    raise exception 'Permission denied' using errcode='42501';
  end if;
  return query select u.id,u.email,u.name from private.users u where lower(u.email)=lower(e);
end $$;

drop function if exists private.is_platform_owner(uuid);
create or replace function private.is_platform_owner(o uuid,u uuid) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
  -- Only the account itself or an administrator of the explicit workspace may
  -- inspect this flag; arbitrary tenant ids must not reveal privileged accounts.
  if u <> private.uid() and not private.can(o,'manage') then
    raise exception 'Permission denied' using errcode='42501';
  end if;
  return exists(select 1 from private.platform_owners p where p.user_id=u);
end $$;

-- Camera viewers need to resolve gateway configuration and building state
-- without being granted direct access to encrypted secrets or property rows.
create or replace function private.camera_secret(cam uuid) returns text
language sql stable security definer set search_path='' as $$
  select s.encrypted_config from private.camera_secrets s
  where s.camera_id=cam and private.camera_view(cam)
$$;

create or replace function private.save_camera_secret(cam uuid,cfg text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not private.camera_manage(cam) then
    raise exception 'Permission denied' using errcode='42501';
  end if;
  insert into private.camera_secrets(camera_id,encrypted_config) values(cam,cfg)
  on conflict(camera_id) do update set encrypted_config=excluded.encrypted_config;
end $$;

create or replace function private.camera_building_active(cam uuid) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
  if not private.camera_view(cam) then
    raise exception 'Permission denied' using errcode='42501';
  end if;
  return exists(
    select 1 from public.cameras c join public.properties p
      on p.id=c.property_id and p.org_id=c.org_id
    where c.id=cam and p.status='active'
  );
end $$;

create or replace function private.lock_user(u uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if u is distinct from private.uid() then
    raise exception 'Permission denied' using errcode='42501';
  end if;
  perform 1 from private.users where id=u for update;
end $$;

create or replace function private.notification_target(o uuid,u uuid) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
  if u <> private.uid() and not private.can(o,'manage') then
    raise exception 'Permission denied' using errcode='42501';
  end if;
  return exists(select 1 from private.memberships m where m.org_id=o and m.user_id=u);
end $$;

create or replace function private.create_notification(o uuid,u uuid,msg text) returns uuid
language plpgsql security definer set search_path='' as $$
declare n uuid;
begin
  if not private.can(o,'manage') or not private.notification_target(o,u) then
    raise exception 'Permission denied' using errcode='42501';
  end if;
  insert into public.notifications(org_id,user_id,message) values(o,u,msg) returning id into n;
  return n;
end $$;

drop function if exists private.push_device_ids(uuid,uuid);
create or replace function private.push_device_ids(o uuid,u uuid) returns table(id uuid)
language plpgsql stable security definer set search_path='' as $$
begin
  if u <> private.uid() and not private.can(o,'manage') then
    raise exception 'Permission denied' using errcode='42501';
  end if;
  return query select d.id from private.push_devices d
    where d.user_id=u and d.enabled and private.notification_target(o,u);
end $$;

create or replace function private.camera_audit(cam uuid,act text) returns void
language plpgsql security definer set search_path='' as $$
declare o uuid;
begin
  if private.uid() is null or not private.camera_view(cam) then
    raise exception 'Permission denied' using errcode='42501';
  end if;
  select org_id into o from public.cameras where id=cam;
  if act='live_view_started' then
    null;
  elsif act in ('camera_added','configuration_updated')
    or act like 'connection_test:%' or act like 'viewer_granted:%' or act like 'viewer_revoked:%' then
    if not private.can(o,'manage') then
      raise exception 'Permission denied' using errcode='42501';
    end if;
    if (act like 'viewer_granted:%' or act like 'viewer_revoked:%')
      and not (act ~ '^viewer_(granted|revoked):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        and exists(select 1 from private.memberships m where m.org_id=o and m.user_id=split_part(act,':',2)::uuid)) then
      raise exception 'Invalid camera audit target' using errcode='22023';
    end if;
  else
    raise exception 'Invalid camera audit action' using errcode='22023';
  end if;
  insert into public.audit_logs(org_id,actor_id,entity,entity_id,action)
  values(o,private.uid(),'camera_access',cam,act);
end $$;

create or replace function private.push_target_device(o uuid,d uuid,n uuid) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
  if not private.can(o,'manage') then
    raise exception 'Permission denied' using errcode='42501';
  end if;
  return exists(
    select 1 from private.push_devices pd
    join private.memberships m on m.user_id=pd.user_id and m.org_id=o
    join public.notifications nt on nt.id=n and nt.user_id=pd.user_id and nt.org_id=o
    where pd.id=d
  );
end $$;

create or replace function private.lock_org(o uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not (private.can(o,'manage') or private.can(o,'finance')) then
    raise exception 'Permission denied' using errcode='42501';
  end if;
  perform 1 from public.organizations where id=o for update;
end $$;

create or replace function private.charge_manage(ch uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from public.recurring_charges r
    where r.id = ch and private.can(r.org_id,'finance')
  )
$$;

create or replace function private.plan_manage(p uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from public.maintenance_plans p2
    where p2.id = p and private.can(p2.org_id,'maintain')
  )
$$;

revoke all on function
  private.user_by_email(uuid,text),
  private.is_platform_owner(uuid,uuid),
  private.camera_secret(uuid),
  private.save_camera_secret(uuid,text),
  private.camera_building_active(uuid),
  private.lock_user(uuid),
  private.notification_target(uuid,uuid),
  private.create_notification(uuid,uuid,text),
  private.push_device_ids(uuid,uuid),
  private.push_target_device(uuid,uuid,uuid),
  private.camera_audit(uuid,text),
  private.lock_org(uuid),
  private.shares_org(uuid),
  private.camera_manage(uuid),
  private.camera_session_access(uuid),
  private.charge_manage(uuid),
  private.plan_manage(uuid) from public;
grant execute on function
  private.user_by_email(uuid,text),
  private.is_platform_owner(uuid,uuid),
  private.camera_secret(uuid),
  private.save_camera_secret(uuid,text),
  private.camera_building_active(uuid),
  private.lock_user(uuid),
  private.notification_target(uuid,uuid),
  private.create_notification(uuid,uuid,text),
  private.push_device_ids(uuid,uuid),
  private.push_target_device(uuid,uuid,uuid),
  private.camera_audit(uuid,text),
  private.lock_org(uuid),
  private.shares_org(uuid),
  private.camera_manage(uuid),
  private.camera_session_access(uuid),
  private.charge_manage(uuid),
  private.plan_manage(uuid) to towerflow_client;

-- Organizations can be created by any authenticated actor.
alter table public.organizations enable row level security;
drop policy if exists org_insert on public.organizations;
create policy org_insert on public.organizations for insert to towerflow_client
  with check(private.uid() is not null);
grant insert on public.organizations to towerflow_client;

-- Memberships and permission rules are written only by organization admins.
alter table private.memberships enable row level security;
drop policy if exists admin_membership_write on private.memberships;
create policy admin_membership_write on private.memberships for all to towerflow_client
  using(private.can(org_id,'manage')) with check(private.can(org_id,'manage'));
grant select,insert,update,delete on private.memberships to towerflow_client;

alter table private.permission_rules enable row level security;
drop policy if exists permission_rule_read on private.permission_rules;
create policy permission_rule_read on private.permission_rules for select to towerflow_client
  using(user_id = private.uid() or private.can(org_id,'manage'));
drop policy if exists admin_permission_write on private.permission_rules;
create policy admin_permission_write on private.permission_rules for all to towerflow_client
  using(private.can(org_id,'manage')) with check(private.can(org_id,'manage'));
grant select,insert,update,delete on private.permission_rules to towerflow_client;

-- Basic user identity is shared only with people who share an organization.
alter table private.users enable row level security;
drop policy if exists shared_user_read on private.users;
create policy shared_user_read on private.users for select to towerflow_client
  using(private.shares_org(id));
grant select(id,name,email) on private.users to towerflow_client;

-- Service-generated document numbers and generated-run markers.
alter table private.document_sequences enable row level security;
drop policy if exists finance_document_sequence on private.document_sequences;
create policy finance_document_sequence on private.document_sequences for all to towerflow_client
  using(private.can(org_id,'finance')) with check(private.can(org_id,'finance'));
grant select,insert,update on private.document_sequences to towerflow_client;

alter table private.billing_runs enable row level security;
drop policy if exists finance_billing_run on private.billing_runs;
create policy finance_billing_run on private.billing_runs for all to towerflow_client
  using(private.charge_manage(charge_id)) with check(private.charge_manage(charge_id));
grant select,insert on private.billing_runs to towerflow_client;

alter table private.maintenance_runs enable row level security;
drop policy if exists maintain_run on private.maintenance_runs;
create policy maintain_run on private.maintenance_runs for all to towerflow_client
  using(private.plan_manage(plan_id)) with check(private.plan_manage(plan_id));
grant select,insert on private.maintenance_runs to towerflow_client;

-- Camera configuration remains restricted to organization managers; encrypted
-- secrets and sessions are never exposed to viewers.
grant insert,update on public.cameras to towerflow_client;
-- INSERT ... RETURNING is checked against SELECT policies too; camera_view()
-- cannot evaluate a row that is still being inserted.
drop policy if exists camera_insert_returning on public.cameras;
create policy camera_insert_returning on public.cameras for select to towerflow_client
  using(private.can_write(org_id,'cameras','create'));
drop policy if exists camera_insert on public.cameras;
create policy camera_insert on public.cameras for insert to towerflow_client
  with check(private.can_write(org_id,'cameras','create'));
drop policy if exists camera_update on public.cameras;
create policy camera_update on public.cameras for update to towerflow_client
  using(private.can_write(org_id,'cameras','update'))
  with check(private.can_write(org_id,'cameras','update'));

alter table private.camera_secrets enable row level security;
drop policy if exists camera_secret_access on private.camera_secrets;
create policy camera_secret_access on private.camera_secrets for all to towerflow_client
  using(private.camera_manage(camera_id)) with check(private.camera_manage(camera_id));
-- Credential reads and writes go through definer helpers, so the client role
-- has no table privilege on encrypted credentials at all.
revoke all on private.camera_secrets from towerflow_client;

alter table private.camera_grants enable row level security;
drop policy if exists camera_grant_access on private.camera_grants;
create policy camera_grant_access on private.camera_grants for all to towerflow_client
  using(private.camera_manage(camera_id)) with check(private.camera_manage(camera_id));
grant select,insert,update,delete on private.camera_grants to towerflow_client;

alter table private.camera_sessions enable row level security;
drop policy if exists camera_session_read on private.camera_sessions;
create policy camera_session_read on private.camera_sessions for select to towerflow_client
  using(user_id = private.uid() or private.camera_manage(camera_id));
drop policy if exists camera_session_write on private.camera_sessions;
create policy camera_session_write on private.camera_sessions for update to towerflow_client
  using(private.camera_session_access(id)) with check(private.camera_session_access(id));
drop policy if exists camera_session_insert on private.camera_sessions;
create policy camera_session_insert on private.camera_sessions for insert to towerflow_client
  with check(user_id = private.uid() and private.camera_view(camera_id));
grant select,insert,update on private.camera_sessions to towerflow_client;

-- Support tickets remain readable by their owner or assigned staff. Writes are
-- restricted to the ticket owner/staff by service validation and these policies.
alter table public.support_tickets enable row level security;
drop policy if exists staff_support_tickets on public.support_tickets;
create policy staff_support_tickets on public.support_tickets for select to towerflow_client
  using(assigned_to = private.uid());
drop policy if exists support_ticket_insert on public.support_tickets;
create policy support_ticket_insert on public.support_tickets for insert to towerflow_client
  with check(user_id = private.uid());
drop policy if exists support_ticket_update on public.support_tickets;
create policy support_ticket_update on public.support_tickets for update to towerflow_client
  using(user_id = private.uid() or assigned_to = private.uid() or private.can(org_id,'manage'))
  with check(user_id = private.uid() or assigned_to = private.uid() or private.can(org_id,'manage'));
grant insert,update on public.support_tickets to towerflow_client;

alter table public.support_messages enable row level security;
drop policy if exists support_message_insert on public.support_messages;
create policy support_message_insert on public.support_messages for insert to towerflow_client
  with check(sender_user_id = private.uid() and exists(
    select 1 from public.support_tickets st
    where st.id = ticket_id and (st.user_id = private.uid() or st.assigned_to = private.uid())
  ));
grant insert on public.support_messages to towerflow_client;

alter table public.support_grants enable row level security;
drop policy if exists support_grant_read on public.support_grants;
create policy support_grant_read on public.support_grants for select to towerflow_client
  using(support_user_id = private.uid() or private.can(org_id,'manage') or exists(
    select 1 from public.support_tickets st where st.id = ticket_id and st.user_id = private.uid()
  ));
drop policy if exists support_grant_insert on public.support_grants;
create policy support_grant_insert on public.support_grants for insert to towerflow_client
  with check(support_user_id = private.uid());
drop policy if exists support_grant_update on public.support_grants;
create policy support_grant_update on public.support_grants for update to towerflow_client
  using(private.can(org_id,'manage')) with check(private.can(org_id,'manage'));
grant select,insert,update on public.support_grants to towerflow_client;

-- Financial documents are written through balanced journal transactions. RLS
-- still requires finance capability on every individual row.
do $$declare t text;begin
  foreach t in array array['journals','journal_lines','invoices','receipts','expenses'] loop
    execute format('grant insert,update on public.%I to towerflow_client', t);
    execute format('drop policy if exists %I on public.%I', 'finance_insert_'||t, t);
    execute format('create policy %I on public.%I for insert to towerflow_client with check(private.can(org_id,''finance''))', 'finance_insert_'||t, t);
    execute format('drop policy if exists %I on public.%I', 'finance_update_'||t, t);
    execute format('create policy %I on public.%I for update to towerflow_client using(private.can(org_id,''finance'')) with check(private.can(org_id,''finance''))', 'finance_update_'||t, t);
  end loop;
  foreach t in array array['accounting_periods','invoice_lines','recurring_charges','maintenance_plans','ticket_comments'] loop
    execute format('grant insert,update on public.%I to towerflow_client', t);
    execute format('drop policy if exists %I on public.%I', 'service_insert_'||t, t);
    execute format('create policy %I on public.%I for insert to towerflow_client with check(private.can_write(org_id,%L,''create''))', 'service_insert_'||t, t, t);
    execute format('drop policy if exists %I on public.%I', 'service_update_'||t, t);
    execute format('create policy %I on public.%I for update to towerflow_client using(private.can_write(org_id,%L,''update'')) with check(private.can_write(org_id,%L,''update''))', 'service_update_'||t, t, t, t);
  end loop;
end $$;

-- Reassigning a unit from one owner to another removes the old shares.
drop policy if exists delete_ownerships on public.ownerships;
create policy delete_ownerships on public.ownerships for delete to towerflow_client
  using(private.can(org_id,'manage'));
grant delete on public.ownerships to towerflow_client;

-- Direct audit entries and recipient notifications written by service calls.
alter table public.audit_logs enable row level security;
drop policy if exists audit_insert on public.audit_logs;
create policy audit_insert on public.audit_logs for insert to towerflow_client
  with check(actor_id = private.uid() and private.can(org_id,'read'));
grant insert on public.audit_logs to towerflow_client;

alter table public.notifications enable row level security;
-- Recipient-only reads remain defined in schema.sql; managers may create
-- notifications but must not read other members' messages.
drop policy if exists staff_notification_read on public.notifications;
drop policy if exists notification_insert on public.notifications;
create policy notification_insert on public.notifications for insert to towerflow_client
  with check(private.can(org_id,'manage') and private.notification_target(org_id,user_id));
drop policy if exists own_notification_update on public.notifications;
create policy own_notification_update on public.notifications for update to towerflow_client
  using(user_id = private.uid()) with check(user_id = private.uid());
grant insert,update on public.notifications to towerflow_client;

alter table private.push_outbox enable row level security;
drop policy if exists push_outbox_read on private.push_outbox;
create policy push_outbox_read on private.push_outbox for select to towerflow_client
  using(private.can(org_id,'manage'));
drop policy if exists push_outbox_insert on private.push_outbox;
create policy push_outbox_insert on private.push_outbox for insert to towerflow_client
  with check(private.can(org_id,'manage') and private.push_target_device(org_id,device_id,notification_id));
grant select,insert on private.push_outbox to towerflow_client;

-- One-time emergency liabilities use ordinary read/write capabilities rather
-- than a blanket membership policy.
drop policy if exists org_projects on public.emergency_projects;
create policy org_projects_read on public.emergency_projects for select to towerflow_client
  using(private.can_read(org_id,'emergency_projects'));
create policy org_projects_insert on public.emergency_projects for insert to towerflow_client
  with check(private.can_write(org_id,'emergency_projects','create'));
create policy org_projects_update on public.emergency_projects for update to towerflow_client
  using(private.can_write(org_id,'emergency_projects','update'))
  with check(private.can_write(org_id,'emergency_projects','update'));
grant insert,update on public.emergency_projects to towerflow_client;

-- Existing workspaces receive the two accounts used by the hardened finance
-- flows. New workspaces create them lazily when those flows are first used.
insert into public.accounts(org_id,code,name,kind)
select o.id,'2200','Customer credits','liability' from public.organizations o
on conflict(org_id,code) do nothing;
insert into public.accounts(org_id,code,name,kind)
select o.id,'3000','Opening balance equity','equity' from public.organizations o
on conflict(org_id,code) do nothing;

-- Association columns must carry the tenant key as well, otherwise generic
-- writes could attach another organization's invoice/account to this workspace.
do $$declare r record;begin
  for r in
    select conname from pg_constraint
    where conrelid='public.payment_proofs'::regclass and contype='f'
      and conkey = array[(select attnum from pg_attribute where attrelid='public.payment_proofs'::regclass and attname='invoice_id')]
  loop execute format('alter table public.payment_proofs drop constraint %I', r.conname); end loop;
  for r in
    select conname from pg_constraint
    where conrelid='public.payment_proofs'::regclass and contype='f'
      and conkey = array[(select attnum from pg_attribute where attrelid='public.payment_proofs'::regclass and attname='target_account_id')]
  loop execute format('alter table public.payment_proofs drop constraint %I', r.conname); end loop;
  for r in
    select conname from pg_constraint
    where conrelid='public.distribution_shares'::regclass and contype='f'
      and conkey = array[(select attnum from pg_attribute where attrelid='public.distribution_shares'::regclass and attname='invoice_id')]
  loop execute format('alter table public.distribution_shares drop constraint %I', r.conname); end loop;
  for r in
    select conname from pg_constraint
    where conrelid='public.fines'::regclass and contype='f'
      and conkey = array[(select attnum from pg_attribute where attrelid='public.fines'::regclass and attname='invoice_id')]
  loop execute format('alter table public.fines drop constraint %I', r.conname); end loop;
  for r in
    select conname from pg_constraint
    where conrelid='public.credit_transactions'::regclass and contype='f'
      and conkey = array[(select attnum from pg_attribute where attrelid='public.credit_transactions'::regclass and attname='invoice_id')]
  loop execute format('alter table public.credit_transactions drop constraint %I', r.conname); end loop;
  for r in
    select conname from pg_constraint
    where conrelid='public.invoices'::regclass and contype='f'
      and conkey = array[(select attnum from pg_attribute where attrelid='public.invoices'::regclass and attname='project_id')]
  loop execute format('alter table public.invoices drop constraint %I', r.conname); end loop;
end $$;

alter table public.payment_proofs add constraint payment_proofs_invoice_org_fkey
  foreign key (org_id, invoice_id) references public.invoices(org_id,id);
alter table public.payment_proofs add constraint payment_proofs_account_org_fkey
  foreign key (org_id, target_account_id) references public.money_accounts(org_id,id);
alter table public.distribution_shares add constraint distribution_shares_invoice_org_fkey
  foreign key (org_id, invoice_id) references public.invoices(org_id,id);
alter table public.fines add constraint fines_invoice_org_fkey
  foreign key (org_id, invoice_id) references public.invoices(org_id,id);
alter table public.credit_transactions add constraint credit_transactions_invoice_org_fkey
  foreign key (org_id, invoice_id) references public.invoices(org_id,id);
alter table public.invoices add constraint invoices_project_org_fkey
  foreign key (org_id, project_id) references public.emergency_projects(org_id,id);

commit;
