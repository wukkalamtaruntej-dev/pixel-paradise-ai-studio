-- Pixel Paradise AI Studio — Migration 004: Render-Safe Cloud Persistence
-- Run this once in Supabase SQL Editor (alongside schema.sql) so all projects,
-- saved Colab worker links, generated images, MP3 voices, clips & exported MP4s
-- survive Render free-tier restarts and redeploys permanently (₹0).
--
-- Security: studio_state has RLS enabled with NO public/anon policies.
-- Only your backend server holding SUPABASE_SERVICE_ROLE_KEY can read/write it.

create table if not exists public.studio_state (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.studio_state enable row level security;

-- Ensure private asset bucket exists for server-side uploads/exports backups.
insert into storage.buckets (id, name, public)
values ('pixel-paradise-assets', 'pixel-paradise-assets', false)
on conflict (id) do nothing;
