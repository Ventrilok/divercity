-- The sign-up form sends the chosen pseudonym as the account's display_name metadata, so the profile takes it.
-- Its length, characters and uniqueness stay checked by the profiles table: an invalid or taken name makes the
-- whole sign-up fail, leaving no account. The automatic name stays for accounts created without a pseudonym,
-- from the Supabase dashboard or the API.
create or replace function public.create_profile() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      'Plongeur ' || left(replace(new.id::text, '-', ''), 8)
    )
  );
  return new;
end;
$$;

-- The sign-up form says "already taken" before sending anything: Supabase Auth only returns a generic error
-- when the database refuses a sign-up. Profiles are public, so this reveals nothing new.
create function public.display_name_taken(candidate text) returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (select 1 from public.profiles where lower(display_name) = lower(candidate));
$$;

-- Open to visitors, who sign up, and to divers, who rename themselves; nobody else needs it.
revoke execute on function public.display_name_taken(text) from public;
grant execute on function public.display_name_taken(text) to anon, authenticated;
