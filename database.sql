-- Paste into Supabase > SQL Editor > Run (once)
create table profiles(id uuid primary key references auth.users on delete cascade,
 name text not null, town text, verified boolean default false, role text default 'user',
 banned boolean default false, joined timestamptz default now());
create table contacts(id uuid primary key references profiles on delete cascade, phone text not null);
create table listings(id bigint generated always as identity primary key,
 seller uuid not null default auth.uid() references profiles on delete cascade,
 title text not null check(char_length(title)<=80), description text check(char_length(description)<=2000),
 category text not null, price numeric check(price>=0), negotiable boolean default false,
 condition text, town text not null, photos text[] default '{}' check(cardinality(photos)<=5),
 status text default 'active' check(status in('active','sold','removed')),
 views int default 0, created timestamptz default now(), expires timestamptz default now()+interval '30 days');
create table favourites(user_id uuid default auth.uid() references profiles on delete cascade,
 listing bigint references listings on delete cascade, primary key(user_id,listing));
create table reports(id bigint generated always as identity primary key, listing bigint references listings on delete cascade,
 reporter uuid default auth.uid(), reason text not null, status text default 'open');

create function is_admin() returns boolean language sql security definer set search_path=public
 as $$select exists(select 1 from profiles where id=auth.uid() and role='admin' and not banned)$$;
create function ok_user() returns boolean language sql security definer set search_path=public
 as $$select exists(select 1 from profiles where id=auth.uid() and not banned)$$;

create function new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into profiles(id,name,town) values(new.id,coalesce(new.raw_user_meta_data->>'name','User'),new.raw_user_meta_data->>'town');
 insert into contacts values(new.id,coalesce(new.raw_user_meta_data->>'phone',''));
 return new;
end$$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

create function listing_rules() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if tg_op='UPDATE' then
  if old.status='removed' and not is_admin() then raise exception 'Removed by admin'; end if;
  if new.expires is distinct from old.expires then new.expires=now()+interval '30 days'; end if;
 end if;
 if new.status='active' and (select count(*) from listings where seller=new.seller and status='active'
   and expires>now() and id is distinct from new.id)>=5 then raise exception 'Free limit: 5 active listings'; end if;
 return new;
end$$;
create trigger rules before insert or update of status,expires on listings for each row execute function listing_rules();

create function add_view(lid bigint) returns void language sql security definer set search_path=public
 as $$update listings set views=views+1 where id=lid and status='active'$$;

alter table profiles enable row level security; alter table contacts enable row level security;
alter table listings enable row level security; alter table favourites enable row level security;
alter table reports enable row level security;

revoke insert,update on profiles,listings from anon,authenticated;
grant insert(title,description,category,price,negotiable,condition,town,photos) on listings to authenticated;
grant update(title,description,category,price,negotiable,condition,town,photos,status,expires) on listings to authenticated;

create policy p1 on profiles for select using(true);
create policy c1 on contacts for select to authenticated using(true);
create policy l1 on listings for select using((status<>'removed' and expires>now()) or seller=auth.uid() or is_admin());
create policy l2 on listings for insert with check(seller=auth.uid() and ok_user());
create policy l3 on listings for update using((seller=auth.uid() and ok_user()) or is_admin());
create policy l4 on listings for delete using(seller=auth.uid() or is_admin());
create policy f1 on favourites using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy r1 on reports for insert with check(reporter=auth.uid() and ok_user());
create policy r2 on reports for select using(is_admin());
create policy r3 on reports for update using(is_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('photos','photos',true,1048576,'{image/jpeg}');
create policy s1 on storage.objects for insert to authenticated
 with check(bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text and public.ok_user());

-- AFTER you sign up in the app, make yourself admin (change the email):
-- update profiles set role='admin' where id=(select id from auth.users where email='you@example.com');
-- Run once in Supabase SQL Editor, AFTER setup.sql
create table messages(id bigint generated always as identity primary key,
 sender uuid not null default auth.uid() references profiles on delete cascade,
 recipient uuid not null references profiles on delete cascade,
 listing bigint references listings on delete set null,
 body text not null check(char_length(body) between 1 and 1000), created timestamptz default now());
alter table messages enable row level security;
create policy m1 on messages for select using(auth.uid() in(sender,recipient));
create policy m2 on messages for insert with check(sender=auth.uid() and recipient<>auth.uid() and ok_user());
-- Sold and ended listings stay visible on seller profiles
drop policy l1 on listings;
create policy l1 on listings for select using(status<>'removed' or seller=auth.uid() or is_admin());
-- Run once in Supabase SQL Editor, after setup.sql and update.sql
alter table listings add kind text not null default 'Item'
 check(kind in('Item','Event','Advert','Job','Service','Update')), add event_date date;
grant insert(kind,event_date), update(kind,event_date) on listings to authenticated;
create table likes(listing bigint references listings on delete cascade,
 user_id uuid default auth.uid() references profiles on delete cascade, primary key(listing,user_id));
create table comments(id bigint generated always as identity primary key,
 listing bigint not null references listings on delete cascade,
 author uuid not null default auth.uid() references profiles on delete cascade,
 body text not null check(char_length(body) between 1 and 500), created timestamptz default now());
alter table likes enable row level security; alter table comments enable row level security;
create policy k1 on likes for select using(true);
create policy k2 on likes for insert with check(user_id=auth.uid() and ok_user());
create policy k3 on likes for delete using(user_id=auth.uid());
create policy n1 on comments for select using(true);
create policy n2 on comments for insert with check(author=auth.uid() and ok_user());
create policy n3 on comments for delete using(author=auth.uid() or is_admin()
 or exists(select 1 from listings l where l.id=listing and l.seller=auth.uid()));

-- Admin: verify or ban users
create function admin_set_user(uid uuid, make_verified boolean, make_banned boolean)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not is_admin() then raise exception 'Admins only'; end if;
 if make_banned and exists(select 1 from profiles where id=uid and role='admin') then
  raise exception 'An admin cannot be banned'; end if;
 update profiles set verified=make_verified, banned=make_banned where id=uid;
end$$;
revoke execute on function admin_set_user(uuid,boolean,boolean) from public, anon;
grant execute on function admin_set_user(uuid,boolean,boolean) to authenticated;
revoke execute on function new_user(), listing_rules() from public, anon, authenticated;
