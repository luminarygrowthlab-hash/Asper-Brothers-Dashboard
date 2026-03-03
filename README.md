# Wanda Water

Next.js project with Supabase integration for user account management and monitoring of atmospheric water generation units.

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database & Auth**: Supabase
- **Maps**: Mapbox GL, react-map-gl
- **Charts**: Recharts
- **UI**: Material UI, Tailwind CSS, Emotion
- **Forms**: React Hook Form, Yup validation
- **PDF Export**: Playwright (Chromium), @sparticuz/chromium (Vercel)
- **Tables**: TanStack React Table

## Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account
- Mapbox account (for map features)

## Clone the Repository

```bash
git clone <repository-url>
cd wanda-water
```

## Install Dependencies

```bash
npm install
```

## Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_MAPBOX_TOKEN=your-mapbox-access-token
```

### Variable Description

| Variable | Description |
|---------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL (Dashboard → Settings → API) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous/public key |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Mapbox Access Token from [https://account.mapbox.com/access-tokens/](https://account.mapbox.com/access-tokens/) |

## Running the Application

**Development:**

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000).

**Production build:**

```bash
npm run build
npm start
```

**Linting:**

```bash
npm run lint
```

## Vercel Deployment

The app is configured to work with Vercel. To run it as intended (including PDF export), connect this repository to Vercel and deploy. Add the environment variables in the Vercel project settings.
