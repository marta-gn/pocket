create or replace function public.seed_defaults_for(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.category_groups where user_id = p_user) then return; end if;

  insert into public.wallets (user_id, name, emoji, sort_order)
  values (p_user, 'Cuenta principal', '🏦', 0);

  insert into public.category_groups (user_id, name, kind, sort_order) values
    (p_user, 'Ingresos', 'income', 0),
    (p_user, 'Gastos vitales', 'expense', 1),
    (p_user, 'Suscripciones', 'expense', 2),
    (p_user, 'Ocio y estilo de vida', 'expense', 3);

  insert into public.categories (user_id, group_id, name, emoji, sort_order)
  select p_user, g.id, c.name, c.emoji, c.ord
  from (values
    ('Ingresos','Nómina','💼',0), ('Ingresos','Bizums','📲',1),
    ('Gastos vitales','Alquiler','🏠',0), ('Gastos vitales','Luz','💡',1),
    ('Gastos vitales','Gas','🔥',2), ('Gastos vitales','Agua','💧',3),
    ('Gastos vitales','Internet y móvil','📱',4), ('Gastos vitales','Supermercado & comida','🛒',5),
    ('Gastos vitales','Gatas','🐱',6), ('Gastos vitales','T-Jove','🚇',7),
    ('Gastos vitales','Psicóloga','🧠',8), ('Gastos vitales','Reforma','🔨',9),
    ('Suscripciones','HBO','📺',0), ('Suscripciones','Spotify','🎵',1), ('Suscripciones','Apple iCloud','☁️',2),
    ('Ocio y estilo de vida','Tabaco','🚬',0), ('Ocio y estilo de vida','Ropa','👕',1),
    ('Ocio y estilo de vida','Tecnología','💻',2), ('Ocio y estilo de vida','Bizums','📲',3),
    ('Ocio y estilo de vida','Regalos','🎁',4), ('Ocio y estilo de vida','Comer fuera / cervezas','🍻',5),
    ('Ocio y estilo de vida','Pedir a domicilio','🛵',6), ('Ocio y estilo de vida','Cafeterías','☕',7),
    ('Ocio y estilo de vida','Fiesta','🎉',8), ('Ocio y estilo de vida','Conciertos','🎤',9),
    ('Ocio y estilo de vida','Cine','🎬',10), ('Ocio y estilo de vida','Viajes','✈️',11),
    ('Ocio y estilo de vida','Club de lectura','📚',12), ('Ocio y estilo de vida','Casa','🛋️',13)
  ) as c(grp, name, emoji, ord)
  join public.category_groups g on g.user_id = p_user and g.name = c.grp;
end $$;

revoke execute on function public.seed_defaults_for(uuid) from public, anon, authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.seed_defaults_for(new.id);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

