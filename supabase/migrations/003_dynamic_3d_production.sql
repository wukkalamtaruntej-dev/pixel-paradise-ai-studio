-- Pixel Paradise AI Studio — Additive Migration 003
-- Adds dynamic per-project 3D visual direction, unique environments, shot continuity,
-- creative direction, QC report, and explicit character-reuse flags.
-- Safe to run on top of schema.sql + 002_script_to_animation.sql.

alter table public.projects
  add column if not exists animation_mode text not null default '3d_cinematic',
  add column if not exists three_d_direction text not null default 'auto',
  add column if not exists creative_direction text not null default '',
  add column if not exists visual_direction jsonb,
  add column if not exists environments jsonb not null default '[]'::jsonb,
  add column if not exists use_existing_characters boolean not null default false,
  add column if not exists source_character_project_id uuid references public.projects(id) on delete set null,
  add column if not exists production_plan_source text not null default 'local_dynamic',
  add column if not exists qc_report jsonb;

alter table public.scenes
  add column if not exists environment_id text,
  add column if not exists shot_type text not null default 'medium',
  add column if not exists continuity_notes text not null default '';
