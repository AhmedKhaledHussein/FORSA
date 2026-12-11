const SITE_FALLBACK = 'https://forrsa.vercel.app';

const shareImages = {
  home: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&h=630&q=85',
  scholarship: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&h=630&q=85',
  internship: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&h=630&q=85',
  job: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&h=630&q=85',
  course: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&h=630&q=85',
  program: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&h=630&q=85',
  competition: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1200&h=630&q=85',
  opportunities: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&h=630&q=85',
};
const categoryType = { scholarship: 'scholarship', internship: 'internship', job: 'job', course: 'course', program: 'program', competition: 'competition' };
export function getDefaultShareImage(type = 'home') {
  return shareImages[type] || shareImages.home;
}


export function getSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL || SITE_FALLBACK;
  try { return new URL(configured).origin; } catch { return SITE_FALLBACK; }
}

const categories = {
  scholarships: {
    key: 'scholarship', label: ['Scholarships', 'المنح الدراسية'],
    title: ['Explore Scholarships | FORSA', 'اكتشف المنح الدراسية | فرصة'],
    description: ['Discover verified scholarships, funding opportunities, eligibility requirements, and application deadlines.', 'اكتشف المنح الدراسية الموثقة وفرص التمويل وشروط التقديم والمواعيد النهائية.'],
  },
  internships: {
    key: 'internship', label: ['Internships', 'التدريبات'],
    title: ['Explore Internships | FORSA', 'اكتشف فرص التدريب | فرصة'],
    description: ['Find internships, gain practical experience, and take your next step with verified opportunities.', 'اكتشف فرص التدريب واكتسب الخبرة العملية وخطوتك المهنية التالية من خلال فرص موثقة.'],
  },
  jobs: {
    key: 'job', label: ['Jobs', 'الوظائف'],
    title: ['Explore Job Opportunities | FORSA', 'اكتشف الوظائف | فرصة'],
    description: ['Explore verified job opportunities and discover your next professional step.', 'استكشف فرص العمل الموثقة واكتشف خطوتك المهنية القادمة.'],
  },
  courses: {
    key: 'course', label: ['Courses', 'الكورسات'],
    title: ['Explore Courses | FORSA', 'اكتشف الكورسات | فرصة'],
    description: ['Discover courses to build practical skills and support your learning journey.', 'اكتشف الكورسات التي تساعدك على تطوير مهاراتك ودعم رحلتك التعليمية.'],
  },
  programs: {
    key: 'program', label: ['Programs', 'البرامج'],
    title: ['Discover Programs | FORSA', 'اكتشف البرامج | فرصة'],
    description: ['Explore educational programs, fellowships, exchanges, and development opportunities.', 'استكشف البرامج التعليمية والزمالات وبرامج التبادل وفرص التطوير.'],
  },
  competitions: {
    key: 'competition', label: ['Competitions', 'المسابقات'],
    title: ['Discover Competitions | FORSA', 'اكتشف المسابقات | فرصة'],
    description: ['Find competitions, challenges, and opportunities to showcase your skills.', 'اكتشف المسابقات والتحديات والفرص لإظهار مهاراتك وتحقيق إنجازاتك.'],
  },
};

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

export function getShareRouteInfo(pathname = '/', lang = 'en') {
  const isArabic = lang === 'ar';
  const path = pathname || '/';
  const detail = path.match(/^\/opportunities\/([0-9a-f-]{36})\/?$/i);
  if (detail) return {
    type: 'opportunity', id: detail[1], label: isArabic ? 'فرصة موثقة' : 'Verified opportunity',
    title: isArabic ? 'تفاصيل الفرصة | فرصة' : 'Opportunity Details | FORSA',
    description: isArabic ? 'اكتشف تفاصيل هذه الفرصة ومتطلبات التقديم ومصدرها الرسمي على منصة فرصة.' : 'Explore this opportunity, its eligibility requirements, application details, and official source on FORSA.',
    noindex: false,
  };

  if (path === '/' || path === '/feed') return {
    type: 'home', label: isArabic ? 'اكتشف فرصتك القادمة' : 'Discover your next opportunity',
    title: isArabic ? 'فرصة | اكتشف فرصتك القادمة' : 'FORSA | Discover Your Next Opportunity',
    description: isArabic ? 'اكتشف المنح الدراسية والتدريبات والوظائف والكورسات والفرص التعليمية والمهنية المناسبة لمستقبلك.' : 'Discover verified scholarships, internships, jobs, courses, and educational opportunities tailored to your future.',
    noindex: false,
  };

  const category = categories[path.replace(/\/$/, '').split('/').pop()];
  if (category && path.split('/').filter(Boolean).length === 1) return {
    type: category.key, label: category.label[isArabic ? 1 : 0],
    title: category.title[isArabic ? 1 : 0], description: category.description[isArabic ? 1 : 0], noindex: false,
  };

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

  const page = publicPages[path.replace(/\/$/, '')];
  if (page) return {
    type: 'home', label: isArabic ? 'منصة فرصة' : 'FORSA platform',
    title: page[isArabic ? 2 : 0], description: page[isArabic ? 3 : 1], noindex: false,
  };

  return {
    type: 'opportunities', label: isArabic ? 'منصة فرصة' : 'FORSA',
    title: isArabic ? 'فرصة | اكتشف فرصتك القادمة' : 'FORSA | Discover Your Next Opportunity',
    description: isArabic ? 'اكتشف الفرص التعليمية والمهنية الموثقة على منصة فرصة.' : 'Discover verified educational and career opportunities on FORSA.',
    noindex: true,
  };
}

export async function getPublicOpportunity(id) {
  if (!/^[0-9a-f-]{36}$/i.test(id || '')) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) return null;

  try {
    const endpoint = new URL('/rest/v1/opportunities', base);
    endpoint.searchParams.set('select', 'id,title,organization,category,summary,country,official_url,eligibility,deadline_at,last_verified_at,status,share_image_url');
    endpoint.searchParams.set('id', 'eq.' + id);
    endpoint.searchParams.set('status', 'eq.active');
    endpoint.searchParams.set('last_verified_at', 'not.is.null');
    endpoint.searchParams.set('limit', '1');
    const response = await fetch(endpoint, {
      headers: { apikey: key, Authorization: 'Bearer ' + key, Accept: 'application/json' },
      next: { revalidate: 300 },
    });
    if (!response.ok) return null;
    const rows = await response.json();
    const opportunity = Array.isArray(rows) ? rows[0] : null;
    if (!opportunity || !opportunity.last_verified_at) return null;
    if (opportunity.deadline_at && Date.parse(opportunity.deadline_at) <= Date.now()) return null;
    return opportunity;
  } catch {
    return null;
  }
}

export async function getShareContent({ pathname = '/', lang = 'en' } = {}) {
  const route = getShareRouteInfo(pathname, lang);
  if (route.type !== 'opportunity') return { ...route, imageUrl: getDefaultShareImage(route.type) };
  const opportunity = await getPublicOpportunity(route.id);
  if (!opportunity) return {
    ...route,
    label: lang === 'ar' ? 'الفرصة غير متاحة' : 'Opportunity unavailable',
    title: lang === 'ar' ? 'هذه الفرصة غير متاحة | فرصة' : 'Opportunity Unavailable | FORSA',
    description: lang === 'ar' ? 'قد تكون هذه الفرصة غير منشورة أو انتهى موعد التقديم عليها.' : 'This opportunity may be unpublished or its application deadline may have passed.',
    noindex: true,
    opportunity: null,
    imageUrl: getDefaultShareImage('opportunities'),
  };
  const isArabic = lang === 'ar';
  const categoryName = categories[({ scholarship: 'scholarships', internship: 'internships', job: 'jobs', course: 'courses', program: 'programs', competition: 'competitions' })[opportunity.category]]?.label[isArabic ? 1 : 0] || (isArabic ? 'فرصة موثقة' : 'Verified opportunity');
  const details = [opportunity.organization, opportunity.country].filter(Boolean).join(' · ');
  const summary = String(opportunity.summary || (isArabic ? 'اكتشف تفاصيل الفرصة ومتطلبات التقديم من مصدرها الرسمي.' : 'Explore the opportunity details and application requirements from its official source.')).replace(/\s+/g, ' ').trim();
  return {
    ...route,
    label: categoryName,
    title: String(opportunity.title || route.title).slice(0, 150) + ' | FORSA',
    description: [details, summary].filter(Boolean).join(' — ').slice(0, 260),
    opportunity,
    imageUrl: opportunity.share_image_url || getDefaultShareImage(categoryType[opportunity.category] || 'opportunities'),
    noindex: false,
  };
}

export async function generateShareMetadata(pathname, searchParams = {}) {
  const lang = searchParams.lang === 'ar' ? 'ar' : 'en';
  const info = await getShareContent({ pathname, lang });
  const siteUrl = getSiteUrl();
  const params = new URLSearchParams();
  for (const key of ['q', 'country', 'lang']) {
    const value = searchParams[key];
    if (typeof value === 'string' && value) params.set(key, value.slice(0, 200));
  }
  const canonical = new URL(pathname || '/', siteUrl);
  if (params.size) canonical.search = params.toString();
  const imageParams = new URLSearchParams({ type: info.type || 'home', lang, v: '3' });
  if (info.id) imageParams.set('id', info.id);
  const image = new URL('/api/og?' + imageParams.toString(), siteUrl).toString();
  return {
    metadataBase: new URL(siteUrl),
    title: info.title,
    description: info.description,
    alternates: { canonical: canonical.toString() },
    robots: info.noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: 'website',
      siteName: 'FORSA | فرصة',
      title: info.title,
      description: info.description,
      url: canonical.toString(),
      locale: lang === 'ar' ? 'ar_EG' : 'en_US',
      alternateLocale: lang === 'ar' ? ['en_US'] : ['ar_EG'],
      images: [{ url: image, width: 1200, height: 630, alt: info.title, type: 'image/png', secureUrl: image }],
    },
    twitter: {
      card: 'summary_large_image',
      title: info.title,
      description: info.description,
      images: [{ url: image, alt: info.title }],
    },
  };
}
