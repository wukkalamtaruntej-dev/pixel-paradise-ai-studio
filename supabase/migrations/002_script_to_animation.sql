-- Pixel Paradise AI Studio — Additive Migration 002
-- Adds description/script/reference-video workflow, project-scoped auto-extracted characters,
-- educational diagram instructions, internal prompts, and real backend pipeline job tracking.
-- Safe to run on top of supabase/schema.sql without dropping any existing rows.

alter table public.projects
  add column if not exists creation_mode text not null default 'script',
  add column if not exists engine text not null default 'auto',
  add column if not exists quality text not null default 'hd',
  add column if not exists caption_style text not null default 'bold_outline',
  add column if not exists project_characters jsonb not null default '[]'::jsonb,
  add column if not exists reference_video jsonb,
  add column if not exists pipeline_stages jsonb not null default '[]'::jsonb;

alter table public.scenes
  add column if not exists action text not null default '',
  add column if not exists expressions jsonb not null default '[]'::jsonb,
  add column if not exists gestures jsonb not null default '[]'::jsonb,
  add column if not exists narration text not null default '',
  add column if not exists subtitle_text text not null default '',
  add column if not exists lighting text not null default 'daylight',
  add column if not exists transition text not null default 'cut',
  add column if not exists engine text not null default '2d_scripted',
  add column if not exists diagram_instructions jsonb not null default '[]'::jsonb,
  add column if not exists image_prompt text not null default '',
  add column if not exists animation_prompt text not null default '',
  add column if not exists negative_prompt text not null default '',
  add column if not exists speech_prompt text not null default '',
  add column if not exists approved boolean not null default false;

create table if not exists public.reference_videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  file_name text not null,
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint not null default 0,
  duration_sec numeric(8,2) not null default 0,
  width int not null default 0,
  height int not null default 0,
  fps numeric(6,2) not null default 30,
  metadata jsonb not null default '{}'::jsonb,
  follow_options jsonb not null default '{}'::jsonb,
  strength text not null default 'medium',
  vision_analysis jsonb,
  created_at timestamptz not null default now()
);

alter table public.reference_videos enable row level security;

drop policy if exists "Users manage own reference videos" on public.reference_videos;
create policy "Users manage own reference videos"
  on public.reference_videos
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
