-- =====================================================================
-- Ustozlar Kundaligi — ma’lumotlar bazasi
-- Supabase → SQL Editor → New query → shu faylni to‘liq joylang → Run.
-- Qayta ishga tushirish xavfsiz: mavjud ma’lumotlar o‘chmaydi.
--
-- Har bir qator user_id orqali bitta ustozga tegishli. Row Level Security
-- tufayli ustoz faqat o‘z qatorlarini ko‘radi va o‘zgartiradi; tizimga
-- kirmagan foydalanuvchi (anon) hech narsani ko‘rmaydi.
-- =====================================================================

create table if not exists public.profiles (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  first_name text not null default '',
  last_name  text not null default '',
  subject    text not null default '',
  class_ids  jsonb not null default '[]'::jsonb,
  phone      text not null default '',
  email      text not null default '',
  school     text not null default '',
  experience integer not null default 0,
  category   text not null default 'specialist',
  bio        text not null default ''
);

create table if not exists public.classes (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null,
  name       text not null,
  leader     text not null default '',
  room       text not null default '',
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.students (
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id           text not null,
  class_id     text not null,
  first_name   text not null,
  last_name    text not null,
  gender       text not null default 'male' check (gender in ('male', 'female')),
  birth_date   date,
  parent_phone text not null default '',
  created_at   timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, class_id) references public.classes (user_id, id) on delete cascade
);

create table if not exists public.grades (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null,
  student_id text not null,
  subject    text not null,
  value      smallint not null check (value between 1 and 10),
  date       date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, student_id) references public.students (user_id, id) on delete cascade
);

-- Yangi ustozda fan tanlanmagan bo‘ladi
alter table public.profiles alter column subject set default '';

-- 10 ballik tizim: avval 5 ballik qilib yaratilgan jadvalni yangilaydi
alter table public.grades drop constraint if exists grades_value_check;
alter table public.grades add constraint grades_value_check check (value between 1 and 10);

-- records: { "<o‘quvchi id>": "present" | "absent" }
create table if not exists public.attendance (
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id       text not null,
  class_id text not null,
  date     date not null,
  records  jsonb not null default '{}'::jsonb,
  saved_at timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, class_id) references public.classes (user_id, id) on delete cascade
);

create table if not exists public.activities (
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id        text not null,
  type      text not null,
  action    text not null,
  params    jsonb not null default '{}'::jsonb,
  group_key text,
  time      timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists students_class_idx   on public.students   (user_id, class_id);
create index if not exists grades_student_idx   on public.grades     (user_id, student_id);
create index if not exists attendance_class_idx on public.attendance (user_id, class_id);

-- ---------------------------------------------------------------------
-- Himoya: RLS va ruxsatlar
-- ---------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['profiles', 'classes', 'students', 'grades', 'attendance', 'activities'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);
  end loop;
end
$$;

-- API yangi jadvallarni darhol ko‘rishi uchun
notify pgrst, 'reload schema';
