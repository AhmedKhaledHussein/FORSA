const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const categories = {
  scholarships: { key: 'scholarship', label: ['Scholarships', 'المنح الدراسية'], title: ['Explore Scholarships | FORSA', 'اكتشف المنح الدراسية | فرصة'], description: ['Explore verified scholarships, funding opportunities, eligibility requirements, and application deadlines.', 'اكتشف المنح الدراسية الموثقة وفرص التمويل وشروط التقديم والمواعيد النهائية.'] },
  internships: { key: 'internship', label: ['Internships', 'التدريبات'], title: ['Explore Internships | FORSA', 'اكتشف فرص التدريب | فرصة'], description: ['Find verified internships, gain practical experience, and take your next career step.', 'اكتشف فرص التدريب الموثقة واكتسب الخبرة العملية وخطوتك المهنية التالية.'] },
  jobs: { key: 'job', label: ['Jobs', 'الوظائف'], title: ['Explore Job Opportunities | FORSA', 'اكتشف الوظائف | فرصة'], description: ['Explore verified job opportunities and discover your next professional step.', 'استكشف فرص العمل الموثقة واكتشف خطوتك المهنية القادمة.'] },
  courses: { key: 'course', label: ['Courses', 'الكورسات'], title: ['Explore Courses | FORSA', 'اكتشف الكورسات | فرصة'], description: ['Discover courses to build practical skills and support your learning journey.', 'اكتشف الكورسات التي تساعدك على تطوير مهاراتك ودعم رحلتك التعليمية.'] },
  programs: { key: 'program', label: ['Programs', 'البرامج'], title: ['Discover Educational Programs | FORSA', 'اكتشف البرامج التعليمية | فرصة'], description: ['Explore educational programs, fellowships, exchanges, and development opportunities.', 'استكشف البرامج التعليمية والزمالات وبرامج التبادل وفرص التطوير.'] },
  competitions: { key: 'competition', label: ['Competitions', 'المسابقات'], title: ['Discover Competitions | FORSA', 'اكتشف المسابقات | فرصة'], description: ['Find competitions, challenges, and opportunities to showcase your skills.', 'اكتشف المسابقات والتحديات والفرص لإظهار مهاراتك وتحقيق إنجازاتك.'] },
};
const categoryByKey = Object.fromEntries(Object.entries(categories).map(([path, value]) => [value.key, { ...value, path }]));
const publicPages = {
  '/about': ['About FORSA | فرصة', 'Learn about FORSA and how we help people discover verified educational and career opportunities.', 'عن فرصة | FORSA', 'تعرّف على منصة فرصة وكيف نساعدك في اكتشاف الفرص التعليمية والمهنية الموثقة.'],
  '/contact': ['Contact FORSA | فرصة', 'Get in touch with the FORSA team.', 'تواصل مع فرصة | FORSA', 'تواصل مع فريق منصة فرصة.'],
  '/faq': ['Frequently Asked Questions | FORSA', 'Find answers about discovering and tracking opportunities on FORSA.', 'الأسئلة الشائعة | فرصة', 'اعرف إجابات الأسئلة الشائعة حول اكتشاف الفرص ومتابعتها على فرصة.'],
  '/for-business': ['FORSA for Business | فرصة', 'Connect your organization with people looking for opportunities.', 'فرصة للمؤسسات | FORSA', 'اربط مؤسستك بالأشخاص الباحثين عن الفرص.'],
  '/tools': ['FORSA Tools | فرصة', 'Explore practical tools to support your career and education journey.', 'أدوات فرصة | FORSA', 'اكتشف الأدوات التي تدعم رحلتك التعليمية والمهنية.'],
  '/tools/cv-builder': ['CV Builder | FORSA', 'Build a professional CV with FORSA tools.', 'إنشاء السيرة الذاتية | فرصة', 'أنشئ سيرة ذاتية احترافية باستخدام أدوات فرصة.'],
  '/privacy': ['Privacy Policy | FORSA', 'Read the FORSA privacy policy.', 'سياسة الخصوصية | فرصة', 'اطّلع على سياسة الخصوصية لمنصة فرصة.'],
  '/terms': ['Terms of Use | FORSA', 'Read the FORSA terms of use.', 'شروط الاستخدام | فرصة', 'اطّلع على شروط استخدام منصة فرصة.'],
  '/learn': ['Learn with FORSA | فرصة', 'Explore learning resources and guidance from FORSA.', 'تعلّم مع فرصة | FORSA', 'اكتشف الموارد والإرشادات التعليمية من فرصة.'],
};
const privatePrefixes = ['/workspace', '/admin', '/login', '/register', '/forgot-password', '/reset-password', '/verify-email', '/onboarding'];
const categoryRoutes = new Set(Object.keys(categories));

export function getSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL
    || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '')
    || (process.env.VERCEL_URL ? 'https://' + process.env.VERCEL_URL : '');
  if (!configured) {
    if (process.env.NODE_ENV !== 'production') return 'http://localhost:3000';
    throw new Error('NEXT_PUBLIC_SITE_URL must be configured for production metadata.');
  }
  const parsed = new URL(configured);
  if (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:') {
    throw new Error('The production FORSA site URL must use HTTPS.');
  }
  return parsed.origin;
}

export function getDefaultShareImage() {
  return null;
}

const cleanText = (value, max = 260) => String(value ?? '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/[\u0000-\u001F\u007F]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, max);

function hashContent(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function normalizePath(pathname = '/') {
  if (typeof pathname !== 'string' || !pathname.startsWith('/') || pathname.startsWith('//')) return '/';
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
}

export function getShareRouteInfo(pathname = '/', lang = 'en') {
  const isArabic = lang === 'ar';
  const path = normalizePath(pathname);
  const detail = path.match(/^\/opportunities\/([^/]+)$/);
  if (detail && UUID_RE.test(detail[1])) {
    return {
      type: 'opportunity', id: detail[1],
      label: isArabic ? 'فرصة موثقة' : 'Verified opportunity',
      title: isArabic ? 'تفاصيل الفرصة | فرصة' : 'Opportunity details | FORSA',
      description: isArabic ? 'اكتشف تفاصيل الفرصة ومتطلبات التقديم ومصدرها الرسمي على منصة فرصة.' : 'Explore this opportunity, its eligibility requirements, and official source on FORSA.',
      noindex: false,
    };
  }
  if (path === '/' || path === '/feed') return {
    type: 'home', label: isArabic ? 'اكتشف فرصتك القادمة' : 'Discover your next opportunity',
    title: isArabic ? 'فرصة | اكتشف فرصتك القادمة' : 'FORSA | Discover Your Next Opportunity',
    description: isArabic ? 'اكتشف المنح الدراسية والتدريبات والوظائف والكورسات والفرص التعليمية والمهنية المناسبة لمستقبلك.' : 'Discover verified scholarships, internships, jobs, courses, and educational opportunities tailored to your future.',
    noindex: false,
  };
  const categoryPath = path.split('/').pop();
  if (categoryRoutes.has(categoryPath) && path.split('/').filter(Boolean).length === 1) {
    const category = categories[categoryPath];
    return { type: category.key, label: category.label[isArabic ? 1 : 0], title: category.title[isArabic ? 1 : 0], description: category.description[isArabic ? 1 : 0], noindex: false };
  }
  if (path === '/opportunities' || path === '/explore') return {
    type: 'opportunities', label: isArabic ? 'كل الفرص' : 'Explore opportunities',
    title: isArabic ? 'اكتشف الفرص | فرصة' : 'Explore Opportunities | FORSA',
    description: isArabic ? 'تصفّح الفرص التعليمية والمهنية الموثقة في مكان واحد.' : 'Explore verified educational and career opportunities in one place.',
    noindex: false,
  };
  if (privatePrefixes.some(prefix => path === prefix || path.startsWith(prefix + '/'))) return {
    type: 'private', label: isArabic ? 'مساحة خاصة' : 'Private area',
    title: isArabic ? 'حسابك | فرصة' : 'Your FORSA Account',
    description: isArabic ? 'سجّل الدخول إلى حسابك على فرصة.' : 'Sign in to your FORSA account.',
    noindex: true,
  };
  const page = publicPages[path];
  if (page) return { type: 'home', label: isArabic ? 'منصة فرصة' : 'FORSA platform', title: page[isArabic ? 2 : 0], description: page[isArabic ? 3 : 1], noindex: false };
  return {
    type: 'opportunities', label: isArabic ? 'منصة فرصة' : 'FORSA',
    title: isArabic ? 'فرصة | اكتشف فرصتك القادمة' : 'FORSA | Discover Your Next Opportunity',
    description: isArabic ? 'اكتشف الفرص التعليمية والمهنية الموثقة على منصة فرصة.' : 'Discover verified educational and career opportunities on FORSA.',
    noindex: true,
  };
}

export async function getPublicOpportunity(id) {
  if (!UUID_RE.test(id || '')) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) return null;
  try {
    const endpoint = new URL('/rest/v1/opportunities', base);
    endpoint.searchParams.set('select', 'id,title,organization,category,summary,country,official_url,eligibility,deadline_at,last_verified_at,status,share_image_url');
    endpoint.searchParams.set('id', 'eq.' + id);
    endpoint.searchParams.set('status', 'eq.active');
    endpoint.searchParams.set('last_verified_at', 'not.is.null');
    endpoint.searchParams.set('or', '(deadline_at.is.null,deadline_at.gt.' + new Date().toISOString() + ')');
    endpoint.searchParams.set('limit', '1');
    const response = await fetch(endpoint, {
      headers: { apikey: key, Authorization: 'Bearer ' + key, Accept: 'application/json' },
      next: { revalidate: 60 },
    });
    if (!response.ok) return null;
    const rows = await response.json();
    const opportunity = Array.isArray(rows) ? rows[0] : null;
    if (!opportunity || opportunity.status !== 'active' || !opportunity.last_verified_at) return null;
    if (Date.parse(opportunity.last_verified_at) > Date.now() + 5 * 60 * 1000) return null;
    if (opportunity.deadline_at && Date.parse(opportunity.deadline_at) <= Date.now()) return null;
    if (!UUID_RE.test(opportunity.id || '') || !categoryByKey[opportunity.category]) return null;
    return opportunity;
  } catch {
    return null;
  }
}

export async function getShareContent({ pathname = '/', lang = 'en', searchParams = {} } = {}) {
  const route = getShareRouteInfo(pathname, lang);
  if (route.type !== 'opportunity') {
    const query = cleanText(searchParams.q, 80);
    const country = cleanText(searchParams.country, 80);
    const category = cleanText(searchParams.category, 50);
    if (route.type !== 'home' && (query || country || category)) {
      const context = [query ? (lang === 'ar' ? 'بحث عن ' + query : 'Search: ' + query) : '', country ? (lang === 'ar' ? 'في ' + country : 'in ' + country) : '', category ? (lang === 'ar' ? 'التصنيف: ' + category : 'Category: ' + category) : ''].filter(Boolean).join(' · ');
      return {
        ...route,
        description: cleanText(route.description + ' ' + context, 260),
        filters: { q: query, country, category },
        imageUrl: null,
        revision: hashContent(route.title + route.description + context),
      };
    }
    return {
      ...route,
      filters: { q: '', country: '', category: '' },
      imageUrl: null,
      revision: hashContent(route.title + route.description),
    };
  }
  const opportunity = await getPublicOpportunity(route.id);
  if (!opportunity) return {
    ...route,
    label: lang === 'ar' ? 'الفرصة غير متاحة' : 'Opportunity unavailable',
    title: lang === 'ar' ? 'هذه الفرصة غير متاحة | فرصة' : 'This opportunity is unavailable | FORSA',
    description: lang === 'ar' ? 'قد تكون هذه الفرصة غير منشورة أو انتهى موعد التقديم عليها.' : 'This opportunity may be unpublished, unverified, suspended, or past its deadline.',
    noindex: true, opportunity: null, imageUrl: null, revision: 'unavailable',
  };
  const isArabic = lang === 'ar';
  const category = categoryByKey[opportunity.category];
  const organization = cleanText(opportunity.organization, 100);
  const country = cleanText(opportunity.country, 80);
  const summary = cleanText(opportunity.summary, 190);
  const eligibility = cleanText(opportunity.eligibility, 110);
  const sourceDomain = (() => { try { return new URL(opportunity.official_url).hostname.replace(/^www\./, ''); } catch { return ''; } })();
  const deadline = opportunity.deadline_at ? new Date(opportunity.deadline_at).toISOString() : null;
  const verifiedAt = new Date(opportunity.last_verified_at).toISOString();
  const deadlineLabel = deadline ? (isArabic ? 'آخر موعد للتقديم: ' : 'Deadline: ') + new Date(deadline).toLocaleDateString(isArabic ? 'ar-EG' : 'en-US') : '';
  const detailParts = [organization, country, deadlineLabel, summary, eligibility ? (isArabic ? 'الأهلية: ' + eligibility : 'Eligibility: ' + eligibility) : '', sourceDomain ? (isArabic ? 'المصدر الرسمي: ' + sourceDomain : 'Official source: ' + sourceDomain) : ''].filter(Boolean);
  const description = cleanText(detailParts.join(' · '), 260);
  const revision = hashContent([opportunity.title, organization, country, sourceDomain, summary, eligibility, deadline || '', verifiedAt, opportunity.status, opportunity.share_image_url || ''].join('|'));
  return {
    ...route,
    type: 'opportunity',
    label: category.label[isArabic ? 1 : 0],
    title: cleanText(opportunity.title, 150) + (isArabic ? ' | فرصة' : ' | FORSA'),
    description,
    opportunity: {
      title: cleanText(opportunity.title, 160), organization, country, category: opportunity.category,
      summary, eligibility, officialDomain: sourceDomain,
      deadlineAt: deadline, lastVerifiedAt: verifiedAt, status: opportunity.status,
    },
    imageUrl: opportunity.share_image_url || null,
    revision,
    noindex: false,
  };
}

export async function generateShareMetadata(pathname, searchParams = {}) {
  const lang = searchParams.lang === 'ar' ? 'ar' : 'en';
  const safePath = normalizePath(pathname);
  const info = await getShareContent({ pathname: safePath, lang, searchParams });
  const siteUrl = getSiteUrl();
  const params = new URLSearchParams();
  for (const key of ['q', 'country', 'category']) {
    const value = searchParams[key];
    if (typeof value === 'string' && value.trim()) params.set(key, cleanText(value, key === 'q' ? 120 : 80));
  }
  params.set('lang', lang);
  const canonical = new URL(safePath, siteUrl);
  canonical.search = params.toString();
  const englishParams = new URLSearchParams(params); englishParams.set('lang', 'en');
  const arabicParams = new URLSearchParams(params); arabicParams.set('lang', 'ar');
  const isPrivate = info.type === 'private';
  const imageParams = new URLSearchParams({ type: info.type || 'home', lang, v: '6', rev: info.revision || '1' });
  if (info.id) imageParams.set('id', info.id);
  for (const key of ['q', 'country', 'category']) {
    const value = searchParams[key];
    if (typeof value === 'string' && value.trim()) imageParams.set(key, cleanText(value, key === 'q' ? 120 : 80));
  }
  const image = isPrivate ? null : new URL('/api/og?' + imageParams.toString(), siteUrl).toString();
  return {
    metadataBase: new URL(siteUrl),
    title: info.title,
    description: info.description,
    alternates: {
      canonical: canonical.toString(),
      languages: { 'en-US': new URL(safePath + '?' + englishParams.toString(), siteUrl).toString(), 'ar-EG': new URL(safePath + '?' + arabicParams.toString(), siteUrl).toString() },
    },
    robots: info.noindex ? { index: false, follow: false, googleBot: { index: false, follow: false, 'max-image-preview': 'large' } } : { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
    openGraph: {
      type: info.type === 'opportunity' ? 'article' : 'website',
      siteName: 'FORSA | فرصة',
      title: info.title,
      description: info.description,
      url: canonical.toString(),
      locale: lang === 'ar' ? 'ar_EG' : 'en_US',
      alternateLocale: lang === 'ar' ? ['en_US'] : ['ar_EG'],
      ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: info.title, type: 'image/png', secureUrl: image }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: info.title,
      description: info.description,
      ...(image ? { images: [{ url: image, alt: info.title }] } : {}),
    },
  };
}
