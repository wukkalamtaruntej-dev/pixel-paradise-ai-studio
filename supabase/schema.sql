-- ==============================================================================
-- Pixel Paradise AI Studio — Consolidated Supabase Schema (Phases 1–6)
-- Run this once in the Supabase SQL Editor for cloud database + RLS + storage.
-- Note: Local ₹0 Demo Mode works out of the box without running this file.
-- ==============================================================================

create extension if not exists "pgcrypto";

-- 1. Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text default '',
  language text not null default 'english' check (language in ('english','telugu','english_telugu','other')),
  aspect_ratio text not null default '16:9' check (aspect_ratio in ('16:9','9:16','1:1')),
  visual_style text not null default 'photorealistic',
  status text not null default 'draft',
  character_ids uuid[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Characters (Character Bible)
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  character_type text not null default 'animal',
  description text not null default '',
  appearance text not null default '',
  colors_clothes text not null default '',
  personality text not null default '',
  voice_type text not null default 'cute_child',
  negative_prompt text not null default 'distorted face, extra limbs, inconsistent colors, blurry, watermark',
  reference_image_path text,
  created_at timestamptz not null default now()
);

-- 3. Character References (multiple reference angles/expressions)
create table if not exists public.character_references (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  character_id uuid not null references public.characters(id) on delete cascade,
  label text not null default 'primary',
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- 4. Scripts (one active script per project)
create table if not exists public.scripts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade unique,
  title text not null,
  audience text default 'Family & Kids',
  duration_sec integer default 60,
  genre text default 'Adventure',
  moral text default '',
  summary text default '',
  raw_text text default '',
  updated_at timestamptz not null default now()
);

-- 5. Scenes
create table if not exists public.scenes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  position integer not null default 0,
  title text not null default '',
  description text not null default '',
  background text not null default '',
  camera_direction text not null default 'Slow push in',
  sfx_suggestion text not null default '',
  duration_sec numeric(5,2) not null default 5.0,
  expression text not null default 'friendly',
  image_path text,
  video_path text,
  lipsync_video_path text,
  music_track_id uuid,
  music_volume numeric(3,2) default 0.30,
  sfx_track_id uuid,
  sfx_volume numeric(3,2) default 0.65,
  sfx_start_sec numeric(5,2) default 0.0,
  character_ids uuid[] default '{}',
  created_at timestamptz not null default now()
);

-- 6. Dialogue lines
create table if not exists public.dialogue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  scene_id uuid not null references public.scenes(id) on delete cascade,
  position integer not null default 0,
  speaker text not null default 'NARRATOR',
  character_id uuid references public.characters(id) on delete set null,
  text text not null,
  emotion text default 'neutral',
  audio_path text,
  duration_sec numeric(5,2)
);

-- 7. Voice settings per speaker/project
create table if not exists public.voice_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  speaker text not null,
  voice_type text not null default 'friendly_narrator',
  provider_voice_id text,
  speed numeric(3,2) default 1.0,
  pitch numeric(4,2) default 0.0,
  unique (project_id, speaker)
);

-- 8. Generated Images
create table if not exists public.generated_images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  scene_id uuid references public.scenes(id) on delete cascade,
  prompt text not null,
  style text not null default 'photorealistic',
  aspect_ratio text not null default '16:9',
  storage_path text not null,
  provider text not null,
  created_at timestamptz not null default now()
);

-- 9. Generated Videos & Lip-Sync Jobs
create table if not exists public.generated_videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  scene_id uuid references public.scenes(id) on delete cascade,
  kind text not null default 'video' check (kind in ('video','lipsync')),
  provider text not null,
  provider_job_id text,
  status text not null default 'queued' check (status in ('queued','processing','completed','failed')),
  duration_sec numeric(5,2) default 5.0,
  storage_path text,
  error_message text,
  estimated_cost_usd numeric(8,4),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 10. Audio Library (Music & SFX with mandatory license tracking)
create table if not exists public.audio_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null check (category in (
    'jungle_ambience','birds_chirping','footsteps','funny_sounds',
    'magical_effects','happy_music','sad_music','suspense_music'
  )),
  source text not null,
  license text not null,
  storage_path text not null,
  duration_sec numeric(6,2),
  created_at timestamptz not null default now()
);

-- 11. Export Jobs
create table if not exists public.export_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  status text not null default 'queued' check (status in ('queued','running','completed','failed')),
  resolution text not null default '720p' check (resolution in ('720p','1080p')),
  aspect_ratio text not null default '16:9' check (aspect_ratio in ('16:9','9:16','1:1')),
  include_fades boolean not null default true,
  allow_still_fallback boolean not null default true,
  progress integer not null default 0,
  output_path text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 12. API Usage & Cost Tracking
create table if not exists public.api_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  capability text not null check (capability in ('llm','image','video','tts','lipsync')),
  provider text not null,
  model text,
  units numeric(10,3) default 1,
  estimated_cost_usd numeric(10,5) default 0,
  status text not null default 'success',
  created_at timestamptz not null default now()
);

-- ==============================================================================
-- Row-Level Security (RLS) — Users can only access their own records
-- ==============================================================================
do $$
declare
  t text;
begin
  foreach t in array array[
    'projects','characters','character_references','scripts','scenes',
    'dialogue','voice_settings','generated_images','generated_videos',
    'audio_files','export_jobs','api_usage'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists %I_owner_all on public.%I;', t, t);
    execute format(
      'create policy %I_owner_all on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);',
      t, t
    );
  end loop;
end $$;

-- Private Storage Bucket
insert into storage.buckets (id, name, public)
values ('pixel-paradise-assets', 'pixel-paradise-assets', false)
on conflict (id) do nothing;

drop policy if exists "pp_assets_owner_all" on storage.objects;
create policy "pp_assets_owner_all" on storage.objects
  for all
  using (bucket_id = 'pixel-paradise-assets' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'pixel-paradise-assets' and auth.uid()::text = (storage.foldername(name))[1]);
