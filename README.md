# LifeLink 🩸

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

LifeLink connects people who need blood with verified donors and blood banks.

**Live demo:** https://life-link-beige.vercel.app/

> LifeLink is for coordination only, not clinical advice. A healthcare professional must confirm suitability.

**Contents:** [Features](#features) · [How it works](#how-it-works) · [Tech stack](#tech-stack) · [Getting started](#getting-started) · [Roadmap](#roadmap)

## Features

- **Blood requests:** create, edit and cancel requests with blood group, units, urgency and deadline
- **Donor profiles:** set blood group, location and availability
- **Blood banks:** register an organization and manage inventory
- **Matching:** exact blood group, with verified resources only, ranked by relevance
- **Discover:** filter verified donors and banks by location and blood group
- **Activity:** accept, decline and track coordination requests, with notifications
- **Privacy:** donor names and contact details are not shared

## How it works

```mermaid
flowchart LR
    A[Create blood request] --> B[Find verified matches]
    B --> C[Request to coordinate]
    C --> D{Donor or bank}
    D -->|Accept| E[Mark complete]
    D -->|Decline| B
```

## Tech stack

React 19, TypeScript, TanStack Start, Router and Query, Tailwind CSS 4, Supabase (Auth and PostgreSQL with row-level security), Vite.

## Getting started

### Prerequisites

- Node.js 22.12 or newer
- A [Supabase](https://supabase.com) project

### Installation

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPO.git
cd YOUR-REPO
npm install --legacy-peer-deps
cp .env.example .env
```

Fill in `.env`:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
SUPABASE_URL=https://YOUR-PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
```

### Database setup

In the Supabase SQL Editor, run the files in `drizzle/migrations/` one at a time, in order from `0000` to `0006`.

Under **Authentication → URL Configuration**, set the Site URL to `http://localhost:5173` and add it to Redirect URLs. Google sign-in also requires the Google provider to be enabled.

### Run

```bash
npm run dev
```

Open http://localhost:5173. Health check: `/api/health`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview the build |
| `npm test` | Run tests |
| `npm run lint` | Lint the code |

## Verifying donors and blood banks

There is no admin screen yet. After checking documents, run in the SQL Editor:

```sql
update public.donors set verification_status = 'VERIFIED'
where user_id = (select id from public.profiles where email = 'donor@example.com');

update public.blood_banks set verification_status = 'VERIFIED'
where user_id = (select id from public.profiles where email = 'bank@example.com');
```

## Project structure

```
src/
  routes/          Pages and API routes
  components/      UI components
  lib/             Auth, validation and types
  integrations/    Supabase clients and database types
  test/            Tests
drizzle/migrations/  Database schema and functions
```

## Known limitations

- No in-app chat or contact handoff after a match is accepted
- Completing a match does not close the request or update inventory
- Donor age and donation interval are not checked for eligibility

## Roadmap

- Admin dashboard for verification
- Consent-based contact sharing
- Automatic request and inventory updates
- SMS alerts and local language support
