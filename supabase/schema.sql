-- Run this in Supabase SQL Editor

-- Create the videos storage bucket (idempotent)
insert into storage.buckets (id, name, public)
values ('videos', 'videos', true)
on conflict (id) do nothing;

-- Storage RLS policies
create policy "Authenticated users can upload videos"
  on storage.objects for insert
  with check (bucket_id = 'videos' and auth.role() = 'authenticated');

create policy "Users can update their own videos"
  on storage.objects for update
  using (bucket_id = 'videos' and auth.uid() = owner);

create policy "Anyone can view videos"
  on storage.objects for select
  using (bucket_id = 'videos');

create policy "Users can delete their own videos"
  on storage.objects for delete
  using (bucket_id = 'videos' and auth.uid() = owner);

-- Videos metadata table
create table public.videos (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  file_path text not null,
  file_size bigint,
  mime_type text,
  created_at timestamptz default now() not null
);

alter table public.videos enable row level security;

create policy "Users can view their own videos"
  on public.videos for select
  using (auth.uid() = user_id);

create policy "Users can insert their own videos"
  on public.videos for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own videos"
  on public.videos for delete
  using (auth.uid() = user_id);
