# Implementation gates
The Blueprint remains authoritative. Existing Next.js/Supabase is an interim implementation, not the final NestJS/Prisma architecture.
- Matching v2: six weighted components, unknown-data coverage and mandatory exclusion; verify CI and database field integration.
- Migration 002: additive profile and opportunity fields; stage, back up, apply and verify RLS before production. Not applied by this commit.
- Public: distinct routes, verified opportunity details, category filters, legal review, accessibility.
- Customer: profile, recommendations, saved, applications, calendar, private documents, notifications, AI tools, settings and support. Each requires real persistence and authorization.
- Admin: opportunities, review workflow, sources, organizations, master data, roles, audit, AI configuration, analytics, reports, content and system operations. No mock success.
- Backend: NestJS, Prisma, validated APIs, authentication and resource authorization; ingestion workers, Redis/BullMQ, pgvector; migration compatibility.
- AI: evidence-backed extraction, versioned rules and prompts, evaluation, cost limits; never invent opportunities.
- Release: successful build, unit/integration/E2E, RLS isolation, backup restoration, production smoke tests and operational monitoring. No completion claim without evidence.
