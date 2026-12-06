-- A diver deletes their own account; their pins and history lines stay, signed "divers-N".

-- The profile must outlive the account to sign "divers-N". Only the sign-up trigger creates profiles.
alter table public.profiles drop constraint profiles_id_fkey;

-- Divers cannot write this column (it is outside the column grants): only the deletion trigger sets it.
alter table public.profiles add column account_deleted boolean not null default false;

-- A deleted account carries a "divers-..." name and a live one never does: nobody else can take that name,
-- and a deleted account cannot change it. For a live diver the check is made on the NFKC-normalised name, so that
-- look-alikes (fullwidth or mathematical letters, normalised before lower-casing, U+2010-U+2015, U+2212, U+FE63 and U+FF0D instead of the hyphen) are refused too.
alter table public.profiles add constraint profiles_reserved_name
  check (
    case when account_deleted
      then starts_with(lower(display_name), 'divers-')
      else lower(normalize(display_name, nfkc)) !~ '^divers[-\u2010-\u2015\u2212\uFE63\uFF0D]'
    end
  );

-- Gives N a unique number without drawing at random or retrying. Nobody but the trigger uses it.
create sequence public.deleted_account_number;
revoke all on sequence public.deleted_account_number from public, anon, authenticated;

-- Same result whether the account is deleted from the site or from the Supabase dashboard.
-- Runs with the owner's rights because divers cannot update account_deleted or touch the audit log.
create function public.anonymise_profile() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set display_name = 'divers-' || nextval('public.deleted_account_number'), account_deleted = true
  where id = old.id;

  -- The deletion text promises the address is erased, but the audit log keeps it (actor_username), tied to the
  -- account only by actor_id. A deletion from the dashboard is logged under the admin's actor_id, with the diver's
  -- id in traits. A missing privilege on the hosted project must never block a deletion.
  begin
    delete from auth.audit_log_entries
    where payload ->> 'actor_id' = old.id::text or payload -> 'traits' ->> 'user_id' = old.id::text;
  exception when insufficient_privilege then
    null;
  end;
  return old;
end;
$$;

-- Only the trigger calls it: nobody may run it directly.
revoke execute on function public.anonymise_profile() from public, anon, authenticated;

create trigger anonymise_profile
  after delete on auth.users
  for each row execute function public.anonymise_profile();

-- Deletes the account of the session, and only it: no parameter. Runs with the owner's rights because the
-- browser holds no service_role key and divers have no right on auth.users.
create function public.delete_my_account() returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = (select auth.uid());
$$;

-- Only signed-in divers have an account to delete.
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- The three rules below are restrictive: they add to the existing rules with AND and grant no right.
-- Each passes only if the session's profile exists and is not a deleted account. A token outlives
-- its account by up to an hour, and must not act in the name of "divers-N" during that time.
create policy "Deleted accounts create no pins" on public.pins
  as restrictive for insert to authenticated
  with check (exists (
    select 1 from public.profiles where id = (select auth.uid()) and not account_deleted
  ));

-- Updates also cover deleting and restoring a pin, which are soft deletes.
create policy "Deleted accounts edit no pins" on public.pins
  as restrictive for update to authenticated
  using (true)
  with check (exists (
    select 1 from public.profiles where id = (select auth.uid()) and not account_deleted
  ));

-- For update only: a rule on profiles that reads profiles and also applied to select would make
-- Postgres stop with "infinite recursion detected in policy".
create policy "Deleted accounts rename nothing" on public.profiles
  as restrictive for update to authenticated
  using (true)
  with check (exists (
    select 1 from public.profiles where id = (select auth.uid()) and not account_deleted
  ));
