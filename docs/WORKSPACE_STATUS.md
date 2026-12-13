# Workspace implementation status
- Public and protected sections now have path-based routing, with legacy hash links retained for compatibility. Shared client shell is still interim, not separate Next.js route-group layout files.
- Database-backed catalog, homepage section ordering/visibility, role directory and guarded role changes, settings and support reports.
- Admin roles: user, editor (own drafts and review submission), admin, super_admin. Initial super admin must be assigned by project owner to a verified account. Never self-promote.
- Review states include draft, pending_review, active, rejected, suspended, expired. Publishing requires administrator and manual source confirmation. No automatic source crawling.
- Existing six-weight matching engine retained, with score coverage and structured fields shown. No admission probability claim.
- Public legal pages are preview notices, not approved policies. Full editorial CMS, documents, AI assistant, advanced analytics, media library, detailed homepage text/image editor, email notifications, SMTP and auth redirects remain pending. 
- Existing Next.js + Supabase Data API architecture is interim; final NestJS/Prisma architecture remains pending.
- Real authenticated E2E and visual testing are required before production launch.
