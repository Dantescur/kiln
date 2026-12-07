# Kiln — Mug Design Studio

Browser-based custom mug designer. Upload artwork, place it on a 3D ceramic mug, and export a preview PNG. Runs fully client-side.

## Features

- Real 3D mug model (glTF) rendered with Three.js
- Image upload (drag/drop or picker) applied as a curved print decal
- Orbit/zoom inspection (OrbitControls)
- Print placement controls: drag to reposition, scale slider, reset
- Mug glaze color presets
- PNG export of the current view
- Supabase client wiring (ready for auth/persistence)

## Tech Stack

- **Vue 3** + **TypeScript** + **Vite**
- **Three.js** (GLTFLoader, OrbitControls, RoomEnvironment/PBR materials)
- **Pinia** for design state
- **Supabase JS** client (`src/utils/supabase.ts`)

## Getting Started

### Prerequisites

- Node.js `^22.18.0` or `>=24.12.0` (see `package.json` engines)
- pnpm

### Install

```sh
pnpm install
```

### Environment

Create `.env.local` in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Use the project's publishable key (safe for client-side use). Do not expose a `service_role`/secret key in the app.

### Run

```sh
pnpm dev
```

### Build

```sh
pnpm build
```

Runs type-checking (`vue-tsc`) and a production Vite build.

### Preview production build

```sh
pnpm preview
```

## Supabase Setup (Google OAuth)

The Supabase client is configured; auth UI/persistence can be built on top. To enable Google sign-in:

1. **Google Cloud Console** ([console.cloud.google.com](https://console.cloud.google.com/))
   - Create/select a project.
   - Configure the **OAuth consent screen** (External is fine for testing). Add app name/support email/contact; default scopes (`openid`, `email`, `profile`) are sufficient.
   - **APIs & Services → Credentials → Create Credentials → OAuth client ID** (Web application).
   - Add Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - Copy the Client ID and Client secret.

2. **Supabase Dashboard** (project → Authentication)
   - **Providers → Google**: enable and paste the Client ID/Secret.
   - **URL Configuration**: set Site URL to your production URL, and add Redirect URLs for local dev and production, e.g. `http://localhost:5173/**` and `https://your-domain.example/**`.

3. **App usage (example)**

```ts
import { supabase } from '@/utils/supabase'

// sign in
await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: { redirectTo: window.location.origin },
})

// session
const { data: { session } } = await supabase.auth.getSession()
supabase.auth.onAuthStateChange((_event, session) => {
  // store session?.user
})

// sign out
await supabase.auth.signOut()
```

## User Settings / Designs (schema example)

For per-user saved designs, create a table with RLS (SQL Editor). Example:

```sql
create table public.designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null default 'Untitled',
  image_path text,
  mug_color text not null default '#f4f1ea',
  scale double precision not null default 1,
  offset_x double precision not null default 0,
  offset_y double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.designs enable row level security;

create policy "designs select own" on public.designs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "designs insert own" on public.designs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "designs update own" on public.designs
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "designs delete own" on public.designs
  for delete to authenticated using ((select auth.uid()) = user_id);

create index designs_user_id_idx on public.designs (user_id);
grant select, insert, update, delete on table public.designs to authenticated;
```

Store uploaded artwork in a private Supabase Storage bucket with per-user path policies; keep only the object path in `image_path`.

## Project Structure

```text
src/
  components/
    MugCanvas.vue        # Three.js viewer mount + reactive wiring
    DesignControls.vue   # upload/placement/glaze controls
  stores/
    design.ts            # Pinia design state
  three/
    MugViewer.ts         # Three.js scene, model load, decal, export
  utils/
    supabase.ts          # Supabase client
  App.vue
  main.ts
  style.css
public/
  models/plain-mug/      # mug glTF + license
```

## Model Credit

This project uses **"Plain Mug"** by [LightSwitch](https://sketchfab.com/edwardlewis450)  
https://sketchfab.com/3d-models/plain-mug-19c8fe5702b544d0a1409d3dac1cf90e  
Licensed under [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/).
