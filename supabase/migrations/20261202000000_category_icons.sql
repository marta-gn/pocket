-- Categories use Material Symbols icon names (https://fonts.google.com/icons) instead of emoji.
-- The allowed names live in src/domain/icons.ts; wallets switch in 20261202000100_wallet_icons.sql.

alter table public.categories add column icon text;

-- Same emoji → icon table as EMOJI_TO_ICON in src/domain/icons.ts. Unknown emoji become null.
update public.categories c set icon = m.icon
from (values
  ('💼','work'), ('📲','send_to_mobile'), ('💰','payments'), ('🏦','account_balance'), ('💶','euro'),
  ('💳','credit_card'), ('🐷','savings'), ('📈','trending_up'), ('🏠','home'), ('💡','lightbulb'),
  ('🔥','local_fire_department'), ('💧','water_drop'), ('📱','smartphone'), ('🛒','shopping_cart'), ('🐱','pets'),
  ('🚇','subway'), ('🧠','psychology'), ('🔨','construction'), ('📺','tv'), ('🎵','music_note'),
  ('☁️','cloud'), ('☁','cloud'), ('🚬','smoking_rooms'), ('👕','checkroom'), ('💻','computer'),
  ('🎁','redeem'), ('🍻','sports_bar'), ('🛵','delivery_dining'), ('☕','local_cafe'), ('🎉','celebration'),
  ('🎤','mic'), ('🎬','movie'), ('✈️','flight'), ('✈','flight'), ('📚','menu_book'),
  ('🛋️','chair'), ('🛋','chair'), ('🚗','directions_car'), ('⛽','local_gas_station'), ('💊','medication'),
  ('🏋️','fitness_center'), ('🏋','fitness_center'), ('✂️','content_cut'), ('✂','content_cut'), ('🎓','school')
) as m(emoji, icon)
where c.emoji = m.emoji;

alter table public.categories drop column emoji;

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

  insert into public.categories (user_id, group_id, name, icon, sort_order)
  select p_user, g.id, c.name, c.icon, c.ord
  from (values
    ('Ingresos','Nómina','work',0), ('Ingresos','Bizums','send_to_mobile',1),
    ('Gastos vitales','Alquiler','home',0), ('Gastos vitales','Luz','lightbulb',1),
    ('Gastos vitales','Gas','local_fire_department',2), ('Gastos vitales','Agua','water_drop',3),
    ('Gastos vitales','Internet y móvil','smartphone',4), ('Gastos vitales','Supermercado & comida','shopping_cart',5),
    ('Gastos vitales','Gatas','pets',6), ('Gastos vitales','T-Jove','subway',7),
    ('Gastos vitales','Psicóloga','psychology',8), ('Gastos vitales','Reforma','construction',9),
    ('Suscripciones','HBO','tv',0), ('Suscripciones','Spotify','music_note',1), ('Suscripciones','Apple iCloud','cloud',2),
    ('Ocio y estilo de vida','Tabaco','smoking_rooms',0), ('Ocio y estilo de vida','Ropa','checkroom',1),
    ('Ocio y estilo de vida','Tecnología','computer',2), ('Ocio y estilo de vida','Bizums','send_to_mobile',3),
    ('Ocio y estilo de vida','Regalos','redeem',4), ('Ocio y estilo de vida','Comer fuera / cervezas','sports_bar',5),
    ('Ocio y estilo de vida','Pedir a domicilio','delivery_dining',6), ('Ocio y estilo de vida','Cafeterías','local_cafe',7),
    ('Ocio y estilo de vida','Fiesta','celebration',8), ('Ocio y estilo de vida','Conciertos','mic',9),
    ('Ocio y estilo de vida','Cine','movie',10), ('Ocio y estilo de vida','Viajes','flight',11),
    ('Ocio y estilo de vida','Club de lectura','menu_book',12), ('Ocio y estilo de vida','Casa','chair',13)
  ) as c(grp, name, icon, ord)
  join public.category_groups g on g.user_id = p_user and g.name = c.grp;
end $$;

revoke execute on function public.seed_defaults_for(uuid) from public, anon, authenticated;
