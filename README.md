# FORSA — فرصة

<p align="center"><strong>Discover verified scholarships, courses, training, jobs, competitions, programs, and events — all in one place.</strong></p>

<p align="center"><a href="https://forrsa.vercel.app">Live Platform</a> · <a href="./README_AR.md">التوثيق بالعربية</a></p>

## Overview

FORSA is a bilingual opportunity-discovery platform for students and early-career professionals. It brings scholarships, courses, training and internships, jobs, competitions, programs, and events into one searchable experience, with official provider links and profile-aware recommendations.

The platform helps users understand opportunity requirements, organize saved opportunities, and track their application progress. Users should always verify current eligibility and deadlines with the official provider.

## Features

- Browse and search opportunities by category.
- Detailed opportunity pages with provider, description, eligibility, requirements, deadlines, fees when known, and official links.
- Profile-aware matching with an explainable match breakdown where data is available.
- Professional profile for education, skills, and interests.
- Save opportunities and organize a personal shortlist.
- Track applications and receive platform notifications.
- Arabic and English interface with RTL support.
- Responsive, installable Progressive Web App experience.
- Admin workspace for managing opportunities and platform content.

## Data quality and trust

FORSA is designed around source-backed listings rather than fabricated opportunities. Records should link to the official provider. Deadlines and fees remain unspecified when the provider has not published them. Images can use provider artwork or category-appropriate fallbacks. Requirements and availability may change, so the official source remains authoritative. Applications are completed through the provider's official channel unless a listing explicitly states otherwise.

## Technology stack

| Layer | Technologies | Purpose |
| --- | --- | --- |
| Web framework | Next.js 16.5 | App Router and web application |
| UI | React 19.2 | Interactive interface |
| Database and authentication | Supabase / PostgreSQL | Data, authentication, and access policies |
| Image processing | Sharp | Image and PWA asset processing |
| PWA | Custom Node.js build scripts | App icons and release manifest |
| Testing | Node.js test runner, Playwright | Automated and end-to-end tests |
| Hosting | Vercel | Production deployment |
| Source control | Git, GitHub | Version control |

Requires Node.js 22 or newer.

## Architecture

~~~text
Browser / Installed PWA
        |
        v
Next.js application (React)
        +-- Opportunity discovery and detail pages
        +-- User profile, saved items and tracking
        +-- Admin workspace
        |
        v
Supabase
        +-- PostgreSQL opportunity and profile data
        +-- Authentication
        +-- Row Level Security (RLS)

Vercel
        +-- Next.js hosting
        +-- PWA asset generation during build
~~~

Supabase access must follow Row Level Security policies. Privileged credentials must remain server-side and must never be committed or exposed to browser code.

## Run locally

~~~bash
git clone https://github.com/AhmedKhaledHussein/FORSA.git
cd FORSA
npm install
~~~

Configure the environment variables required by the application for the Supabase project. Keep local environment files and secrets out of Git.

~~~bash
npm run dev
~~~

Open http://localhost:3000.

## Quality checks

~~~bash
npm test
npm run build
npm run test:e2e
~~~

Playwright end-to-end tests require the relevant browser binaries and a configured test environment.

## Deployment

- Production: https://forrsa.vercel.app
- Repository: https://github.com/AhmedKhaledHussein/FORSA

Configure required environment variables in Vercel. A successful local build does not by itself verify production data, authentication, or external integrations.

## Scope and responsible use

FORSA is an evolving platform. Opportunity records, eligibility, images, deadlines, and provider links require ongoing review. The platform does not guarantee acceptance, funding, employment, or selection. Users should read the provider's official terms and apply through authorized channels.

## Roadmap

- Expand verified opportunities across all supported categories.
- Improve provider and deadline verification.
- Continue refining mobile opportunity cards and detail pages.
- Improve profile matching and explainability.
- Expand notifications and application tracking.
- Maintain accessibility, security, and responsive performance.

---

<p align="center"><strong>FORSA — فرصة</strong><br/>Verified sources. Your ambition.</p>
