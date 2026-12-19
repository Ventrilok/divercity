-- Statues get their own pin type, next to structures. Postgres cannot remove an enum value once it is added.
alter type public.pin_type add value 'statue' after 'structure';
