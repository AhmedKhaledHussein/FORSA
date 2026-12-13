# Initial MVP — implementation status
- Next.js UI with Supabase Auth and RLS-protected Data API for initial vertical slice.
- This is an interim foundation, not the final NestJS/Prisma architecture described in the Blueprint. Do not remove the planned API layer without approval.
- Admin membership must be manually assigned to an existing verified account by the database owner. No self-service promotion.
- No fabricated opportunities are seeded. Editors must verify real official sources.
- Matching is preliminary: exact structured country and education rules, category preference only. Not the six-component final score.
- Pending: full TypeScript/NestJS/Prisma, source registry, human review workflow, quality scoring, rule composition, AI, notifications, full localization, production security review, dependency lockfile and E2E tests.
- Run npm install, npm test and npm run build. Set both public Supabase environment variables in Vercel. Configure Supabase Auth Site URL and allowed redirect URLs.
