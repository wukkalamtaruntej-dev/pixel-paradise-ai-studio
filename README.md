# Pixel Paradise AI Studio

**Create Stories. Bring Characters to Life.**

## Host Online in 2 Minutes (Share a Public Link)

No command line needed — pick **one** button below and sign in with GitHub:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/wukkalamtaruntej-dev/pixel-paradise-ai-studio)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/wukkalamtaruntej-dev/pixel-paradise-ai-studio)

- **Best overall (includes FFmpeg MP4 export):** Click **Deploy to Render** above → sign in with GitHub → click **Apply** (`render.yaml` auto-configures Docker + FFmpeg + free plan). Wait ~3 minutes and share your live `https://....onrender.com` link with anyone! *(Free Render instances sleep when idle and take ~30s to wake up.)*
- **Fastest UI link (no FFmpeg):** Click **Deploy with Vercel** above → sign in with GitHub → click **Deploy**. Note: Vercel serverless does not run FFmpeg MP4 export and uses temporary `/tmp` storage.

*(Works right away in **₹0 Mode** with zero API keys! Add Supabase or AI keys later only if you want persistent accounts or paid AI generation.)*

---

A complete full-stack AI realistic & 3D cartoon video creation platform built with **Next.js 15 (App Router, React 19, TypeScript)**, **Tailwind CSS**, **modular AI provider adapters**, **local ₹0 JSON DB + Supabase schema**, and **real FFmpeg MP4 export**.

## What Works Out of the Box (₹0 Budget, Zero Setup)
- **Dashboard (`/dashboard`):** Create, open, and delete projects in `16:9` YouTube or `9:16` Shorts across **Realistic 35mm**, **3D Cartoon**, **2D Storybook**, or **Anime Film** styles.
- **Character Creator & Bible (`/characters`):** Full CRUD for reusable characters with description, appearance, colors/clothes, personality, voice type, negative prompt, reference image upload, and one-click **Add Leo, Ellie & Blue Bird**.
- **Story Creator (`/projects/[id]` → Story):** English, Telugu, and English + Telugu support. Includes **Smart Script Splitter (₹0 local)** to parse any pasted script immediately, plus real Gemini LLM adapter when `LLM_API_KEY` + `LLM_MODEL` are configured.
- **Scenes & Media:** Timeline strip, add/delete/reorder scenes, free manual image upload, free manual MP4/WebM clip import (up to 100 MB), plus modular AI image (Character Bible + reference images) & async AI video job adapters.
- **Voice Studio (`/voices` & Project tab):** 5 voice types mapped to Google Cloud Chirp 3 HD (`en-US` and `te-IN` Telugu auto-detection), free live browser preview, and MP3 synthesis when `TTS_API_KEY` is set.
- **Audio Library (`/library`):** All 8 categories with mandatory source & licence tracking.
- **FFmpeg MP4 Export:** Real H.264 + AAC export (`720p`/`1080p`, `16:9`/`9:16`), fades, Ken Burns animation fallback for still images, dialogue/music/SFX mixing, progress bar, preview, and download.
- **Settings & API Status (`/settings`):** Server-side only key status, pricing notes, ₹0 alternatives, and API usage tracking table.

## Quick Start (Local)
```bash
cp .env.example .env.local
npm install
npm run dev
```
Open http://localhost:3000 (redirects to `/dashboard`).

### Optional: FFmpeg (for MP4 export)
- Ubuntu/Debian: `sudo apt-get install ffmpeg`
- macOS: `brew install ffmpeg`
- Windows: `winget install Gyan.FFmpeg`

### Optional: Cloud Database & Login Authentication (Supabase)
1. Create a free project at https://supabase.com.
2. Run `supabase/schema.sql` once in the SQL Editor (includes all 12 tables, RLS policies, and the private storage bucket).
3. Under **Authentication → URL Configuration**, add:
   - Site URL: `http://localhost:3000` (and your production URL when deployed)
   - Redirect URLs: `http://localhost:3000/auth/callback` and `http://localhost:3000/reset-password`
4. Enable your preferred providers under **Authentication → Providers**:
   - **Email** (supports Email + Password, Sign Up, Magic Link, and Password Reset)
   - **Google** (paste Google Cloud OAuth Client ID & Secret)
   - **GitHub** (paste GitHub OAuth App Client ID & Secret)
5. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local`.
   - Once set, `src/middleware.ts` protects studio routes and redirects signed-out visitors to `/login`.
   - While unset, the app stays open in **₹0 Local Demo Mode** with a clear setup banner on `/login`.

### Deployment (Docker / Cloud Run / VPS)
Because MP4 export runs FFmpeg, deploy to a container host rather than serverless functions:
```bash
docker build -t pixel-paradise-ai-studio .
docker run -p 3000:3000 --env-file .env.local pixel-paradise-ai-studio
```

## Honesty Notes
- Missing AI keys (`LLM_API_KEY`, `IMAGE_API_KEY`, `VIDEO_API_KEY`, `TTS_API_KEY`, `LIPSYNC_API_KEY`) return `needs_configuration` (`HTTP 503`) with exact setup instructions — never fake AI output.
- Many lip-sync APIs target human faces; test one short cartoon/animal clip before generating batches.
- Confirm commercial-use terms and current pricing on each provider's website before monetizing.
