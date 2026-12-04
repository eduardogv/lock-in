# Lock In

Cross-platform personal productivity PWA (iPhone, Mac, Windows) backed by Supabase Auth, PostgreSQL with Row Level Security (RLS), Realtime, Storage, and Edge Functions.

## Architecture & Communication Flow

The Apple Shortcut never talks to `localhost:5173` or the frontend app. It sends links and images over HTTPS directly to the `ingest-clip` Edge Function in Supabase Cloud, which writes to PostgreSQL and Storage. Your browser (`localhost:5173` during development or Vercel HTTPS in production) reads and syncs directly from Supabase Cloud.

```mermaid
flowchart LR
  Shortcut["Apple Shortcut (iPhone or Mac, any network)"] -->|HTTPS POST + ingest_token| Edge["Supabase Edge Function (ingest-clip)"]
  Edge -->|1. Validate token| Profiles["Postgres (profiles)"]
  Edge -->|2a. Fetch OG metadata for URLs| Web["Target Web Page"]
  Edge -->|2b. Upload image bytes| Storage["Supabase Storage (media bucket)"]
  Edge -->|3. Insert clip row| Clips["Postgres (clips)"]

  PWA["Lock In PWA (localhost:5173 or Vercel)"] <-->|Auth, Data API with RLS, Signed URLs| SupabaseAPI["Supabase Cloud (Auth + Postgres + Storage)"]
  Clips -->|postgres_changes WebSocket| Realtime["Supabase Realtime"]
  Realtime -->|Live UI update| PWA
  SupabaseAPI <--> Clips
  SupabaseAPI <--> Storage
```

Because `ingest-clip` and PostgreSQL run in the cloud, sending clips from your iPhone works even when your Mac and `localhost:5173` are turned off. When you later open `localhost:5173` (or the deployed Vercel app), it fetches the saved rows from Supabase.

## Apple Shortcuts (Two-Shortcut Architecture)

To avoid iOS Shortcuts Content Graph coercions (which fetch X/Instagram/Facebook URLs over HTTP and fail with `Redirection to URL with a scheme that is not HTTP(S)`) and `multipart/form-data` encoding quirks on iOS, ingestion is split into **two separate, signed shortcuts** (gitignored via `*.shortcut` because they embed the personal `ingest_token`):

1. **`Save to lock-in URL`** (receives URLs, Safari Web Pages, Text, Rich Text):
   - Actions: `Text` (`ingest_token`) -> `Ask for Input` (optional custom title) -> `Get Contents of URL` (`POST` JSON `{ url: Shortcut Input, title: Provided Input }` with `Authorization: Bearer <token>`) -> `Show Notification` (`Contents of URL`).
   - No `If`, no `Get URLs from Input`, no image actions on iOS. `supabase/functions/ingest-clip/index.ts` extracts the first `https?://[^\s]+` URL server-side so mixed text+URL shares (X, YouTube, Reddit, Instagram, Facebook, WhatsApp) work cleanly.
2. **`Save to lock-in image`** (receives Images, Photo Media, Generic Files):
   - Actions: `Text` (`ingest_token`) -> `Ask for Input` (optional custom title) -> `Convert Image` (JPEG, quality `0.8`, no metadata) -> `Base64 Encode` (`Line Breaks: None`) -> `Get Contents of URL` (`POST` JSON `{ image_base64, image_mime: "image/jpeg", title }` with `Authorization: Bearer <token>`) -> `Show Notification` (`Contents of URL`).
   - Uses JSON + Base64 (supported natively by `ingest-clip`) to upload into the private `media` Storage bucket and ensure cross-platform rendering (iPhone, Mac, Windows).

## Setup

1. Create a Supabase project (Free tier).
2. Open the **SQL Editor** in Supabase and run `supabase/migrations/0001_init.sql`.
3. Copy `.env.example` to `.env.local` and fill in your credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
4. Install and run locally:
   ```bash
   npm install
   npm run dev
   ```
5. Deploy the `ingest-clip` Edge Function (for Apple Shortcuts Share Sheet):
   ```bash
   supabase functions deploy ingest-clip --no-verify-jwt
   ```

## Verification

- `npm run typecheck`
- `npm run build`
- `npm test`

## Hosting (Stage 1 Deploy)

Deploy `lock-in/` to Vercel or Cloudflare Pages with build command `npm run build`, output directory `dist`, and environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Add your production URL to Supabase **Authentication -> URL Configuration -> Redirect URLs**.
