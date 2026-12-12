'use client';

// Privacy policy and terms of use. Bilingual; content mirrors what the platform
// actually stores (Supabase tables), the services it uses (Supabase, Vercel,
// Resend, browser push services) and what it does not do (no ads, no selling data,
// CV builder stays on the device). Review with legal counsel before relying on it.

const UPDATED = ['12 December 2026', '12 ديسمبر 2026'];
const CONTACT = 'forrsae@gmail.com';

const privacy = [
  ['Who we are', 'من نحن',
    ['FORSA ("we") is a platform that helps people discover educational and career opportunities (scholarships, internships, jobs, courses, programs and competitions) from their official sources. This policy explains what data we collect, why, and the choices you have.'],
    ['فرصة ("نحن") منصة تساعد الأشخاص على اكتشاف الفرص التعليمية والمهنية (المنح والتدريبات والوظائف والكورسات والبرامج والمسابقات) من مصادرها الرسمية. توضح هذه السياسة البيانات التي نجمعها، وسبب جمعها، والخيارات المتاحة لك.']],
  ['Data we collect', 'البيانات التي نجمعها',
    ['Account data: your email address and a securely hashed password (or the identity provider you sign in with).',
     'Profile data you choose to add: name, country, education level, major, skills, languages and preferred opportunity type.',
     'Activity on the platform: opportunities you save, the application status and notes you track, and your notification and appearance preferences.',
     'Reports and messages you send us, including the opportunity they relate to.',
     'Notification data if you enable it: a push subscription for your browser or device, the device type, and whether the app is installed.',
     'Basic technical data needed to run the service, such as server logs kept by our hosting providers.'],
    ['بيانات الحساب: بريدك الإلكتروني وكلمة مرور مُشفّرة بشكل آمن (أو مزوّد الهوية الذي تسجّل الدخول من خلاله).',
     'بيانات الملف الشخصي التي تختار إضافتها: الاسم والدولة والمرحلة الدراسية والتخصص والمهارات واللغات ونوع الفرص المفضّل.',
     'نشاطك على المنصة: الفرص التي تحفظها، وحالة التقديم والملاحظات التي تتابعها، وتفضيلات الإشعارات والمظهر.',
     'البلاغات والرسائل التي ترسلها إلينا، والفرصة المرتبطة بها.',
     'بيانات الإشعارات عند تفعيلها: اشتراك الإشعارات الخاص بمتصفحك أو جهازك، ونوع الجهاز، وما إذا كان التطبيق مثبّتًا.',
     'بيانات تقنية أساسية لازمة لتشغيل الخدمة، مثل سجلات الخوادم لدى مزوّدي الاستضافة.']],
  ['What we do not collect', 'ما لا نجمعه',
    ['The CV builder works entirely in your browser. Your CV is not uploaded to our servers.',
     'We do not show ads, we do not sell personal data, and we do not use third-party advertising trackers.',
     'Applications happen on the official websites of the organizations. We do not receive the documents you submit there.'],
    ['يعمل منشئ السيرة الذاتية بالكامل داخل متصفحك، ولا تُرفع سيرتك الذاتية إلى خوادمنا.',
     'لا نعرض إعلانات، ولا نبيع البيانات الشخصية، ولا نستخدم أدوات تتبّع إعلانية تابعة لأطراف أخرى.',
     'يتم التقديم عبر المواقع الرسمية للجهات، ولا نستلم المستندات التي تقدّمها هناك.']],
  ['How we use data', 'كيف نستخدم البيانات',
    ['To create and secure your account and keep you signed in.',
     'To show opportunities that match your profile and to keep your saved items and application tracking.',
     'To send emails you need (such as verification and password reset) and notifications you turned on.',
     'To review reports, keep opportunity information accurate, and protect the platform from abuse.'],
    ['إنشاء حسابك وحمايته والحفاظ على تسجيل دخولك.',
     'عرض الفرص المناسبة لملفك، والاحتفاظ بالفرص المحفوظة ومتابعة التقديمات.',
     'إرسال الرسائل التي تحتاجها (مثل تأكيد البريد واستعادة كلمة المرور) والإشعارات التي فعّلتها.',
     'مراجعة البلاغات، والحفاظ على دقة بيانات الفرص، وحماية المنصة من إساءة الاستخدام.']],
  ['Service providers', 'مزوّدو الخدمة',
    ['We rely on trusted providers to run FORSA: Supabase (database and authentication), Vercel (hosting), Resend (email delivery), and the push service built into your browser or operating system (notifications). They process data only to provide these services to us. Some of them may store data outside your country.'],
    ['نعتمد على مزوّدين موثوقين لتشغيل فرصة: Supabase (قاعدة البيانات وتسجيل الدخول)، وVercel (الاستضافة)، وResend (إرسال البريد)، وخدمة الإشعارات المدمجة في متصفحك أو نظام التشغيل. يعالج هؤلاء المزوّدون البيانات فقط لتقديم هذه الخدمات لنا، وقد يخزّن بعضهم البيانات خارج بلدك.']],
  ['Local storage on your device', 'التخزين على جهازك',
    ['We store your sign-in session, language and appearance choices in your browser, and the installed app keeps a cache so it loads quickly. You can clear these at any time from your browser settings.'],
    ['نحفظ جلسة تسجيل الدخول واختيارات اللغة والمظهر في متصفحك، ويحتفظ التطبيق المثبّت بنسخة مؤقتة ليعمل بسرعة. يمكنك مسحها في أي وقت من إعدادات المتصفح.']],
  ['Retention and deletion', 'مدة الاحتفاظ والحذف',
    ['We keep your data while your account is active. You can edit your profile, remove saved items and turn off notifications at any time. To delete your account and its data, email us from your account address and we will complete the request within 30 days, except where we must keep limited records for security or legal reasons.'],
    ['نحتفظ ببياناتك طوال فترة نشاط حسابك. يمكنك تعديل ملفك وإزالة الفرص المحفوظة وإيقاف الإشعارات في أي وقت. ولحذف حسابك وبياناته، راسلنا من البريد المسجّل في حسابك وسننفّذ الطلب خلال 30 يومًا، إلا في الحدود التي يلزمنا فيها الاحتفاظ بسجلات محدودة لأسباب أمنية أو قانونية.']],
  ['Your rights', 'حقوقك',
    ['You can ask for a copy of your data, ask us to correct or delete it, or object to a specific use. Contact us at the address below.'],
    ['يحق لك طلب نسخة من بياناتك، أو طلب تصحيحها أو حذفها، أو الاعتراض على استخدام معيّن لها. تواصل معنا عبر العنوان أدناه.']],
  ['Security', 'الأمان',
    ['Data is encrypted in transit, access to personal data is restricted by database security rules, and staff access is limited by role. No system is perfectly secure, so please use a strong, unique password.'],
    ['تُشفَّر البيانات أثناء نقلها، ويخضع الوصول إلى البيانات الشخصية لقواعد أمان في قاعدة البيانات، ويقتصر وصول فريق العمل على ما تسمح به أدوارهم. لا يوجد نظام آمن تمامًا، لذا استخدم كلمة مرور قوية وفريدة.']],
  ['Children', 'الأطفال',
    ['FORSA is intended for people aged 16 and over. If you believe a younger child has created an account, contact us and we will remove it.'],
    ['فرصة موجّهة للأشخاص من عمر 16 عامًا فأكثر. إذا علمت أن طفلًا أصغر سنًّا أنشأ حسابًا، فتواصل معنا وسنحذفه.']],
  ['Changes to this policy', 'تعديل السياسة',
    ['We may update this policy. We will change the date above and, for significant changes, notify you on the platform or by email.'],
    ['قد نحدّث هذه السياسة، وسنغيّر التاريخ أعلاه، وفي حال التغييرات الجوهرية سنُبلغك عبر المنصة أو البريد الإلكتروني.']],
];

const terms = [
  ['About FORSA', 'عن فرصة',
    ['FORSA collects and organizes information about educational and career opportunities published by other organizations. By using the platform you agree to these terms.'],
    ['تجمع فرصة معلومات عن الفرص التعليمية والمهنية التي تنشرها جهات أخرى وتنظّمها. ويُعدّ استخدامك للمنصة موافقةً على هذه الشروط.']],
  ['Opportunity information', 'معلومات الفرص',
    ['We verify opportunities against their official sources, but organizations can change or cancel them at any time. Always confirm the details, eligibility and deadline on the official website before applying.',
     'FORSA is not the organization offering the opportunity and does not decide who is accepted. We do not guarantee acceptance, funding or employment.',
     'Links to external websites are provided for convenience. We are not responsible for their content or practices.'],
    ['نتحقق من الفرص عبر مصادرها الرسمية، لكن قد تغيّرها الجهات أو تلغيها في أي وقت. تأكّد دائمًا من التفاصيل والشروط والموعد النهائي على الموقع الرسمي قبل التقديم.',
     'فرصة ليست الجهة المقدّمة للفرصة، ولا تقرّر من يُقبل. ولا نضمن القبول أو التمويل أو التوظيف.',
     'تُقدَّم روابط المواقع الخارجية لتسهيل الوصول، ولسنا مسؤولين عن محتواها أو ممارساتها.']],
  ['Free service and fees', 'مجانية الخدمة والرسوم',
    ['Using FORSA is free. We never ask you to pay to apply for an opportunity. If anyone asks you for money in FORSA\'s name, report it to us.'],
    ['استخدام فرصة مجاني، ولن نطلب منك أي مبلغ مقابل التقديم على فرصة. إذا طلب منك أحد مالًا باسم فرصة، فأبلغنا بذلك.']],
  ['Your account', 'حسابك',
    ['Provide accurate information, keep your password secret, and tell us if you suspect unauthorized access. You are responsible for activity under your account.'],
    ['قدّم معلومات صحيحة، وحافظ على سرية كلمة المرور، وأبلغنا إذا اشتبهت في دخول غير مصرّح به إلى حسابك. أنت مسؤول عن النشاط الذي يتم من خلال حسابك.']],
  ['Acceptable use', 'الاستخدام المقبول',
    ['Do not misuse the platform: no false reports, spam, scraping at scale, attempts to break security, or content that is illegal, misleading or offensive.',
     'We may suspend or close accounts that break these rules.'],
    ['لا تُسئ استخدام المنصة: يُمنع تقديم بلاغات كاذبة، وإرسال الرسائل المزعجة، والنسخ الآلي للمحتوى على نطاق واسع، ومحاولات اختراق الأمان، وأي محتوى مخالف للقانون أو مضلّل أو مسيء.',
     'يحق لنا إيقاف الحسابات المخالفة لهذه القواعد أو إغلاقها.']],
  ['Organizations', 'الجهات',
    ['Organizations that submit or advertise opportunities confirm that the information is accurate and that they have the right to publish it. We may edit, reject or remove any listing.'],
    ['تؤكد الجهات التي تضيف فرصًا أو تعلن عنها صحة المعلومات وحقها في نشرها. ويحق لنا تعديل أي إعلان أو رفضه أو إزالته.']],
  ['Intellectual property', 'الملكية الفكرية',
    ['The FORSA name, logo and design belong to FORSA. Opportunity names and logos belong to their organizations.'],
    ['اسم فرصة وشعارها وتصميمها مملوكة لفرصة، وأسماء الفرص وشعاراتها مملوكة للجهات المقدّمة لها.']],
  ['Limitation of liability', 'حدود المسؤولية',
    ['The platform is provided "as is". To the extent permitted by law, FORSA is not liable for losses resulting from reliance on opportunity information, missed deadlines, or decisions made by other organizations.'],
    ['تُقدَّم المنصة "كما هي". وفي الحدود التي يسمح بها القانون، لا تتحمّل فرصة مسؤولية أي خسارة ناتجة عن الاعتماد على معلومات الفرص، أو فوات المواعيد، أو قرارات الجهات الأخرى.']],
  ['Changes and contact', 'التعديلات والتواصل',
    ['We may update these terms and will change the date above. Continuing to use FORSA after changes means you accept them.'],
    ['قد نحدّث هذه الشروط وسنغيّر التاريخ أعلاه، ويُعدّ استمرارك في استخدام فرصة بعد التعديل موافقةً عليه.']],
];

export default function LegalPage({kind, t, ar}) {
  const sections = kind === 'privacy' ? privacy : terms;
  const title = kind === 'privacy' ? t('Privacy policy', 'سياسة الخصوصية') : t('Terms of use', 'شروط الاستخدام');
  return <article className="panel detail-page legal-page">
    <h1>{title}</h1>
    <p className="legal-updated">{t('Last updated: ', 'آخر تحديث: ') + UPDATED[ar ? 1 : 0]}</p>
    {sections.map(([en, arTitle, enBody, arBody]) => {
      const body = ar ? arBody : enBody;
      return <section key={en}>
        <h2>{ar ? arTitle : en}</h2>
        {body.length > 1 ? <ul>{body.map(item => <li key={item}>{item}</li>)}</ul> : <p>{body[0]}</p>}
      </section>;
    })}
    <section>
      <h2>{t('Contact us', 'تواصل معنا')}</h2>
      <p>{t('Questions or requests: ', 'للأسئلة والطلبات: ')}<a href={'mailto:' + CONTACT} dir="ltr">{CONTACT}</a></p>
    </section>
  </article>;
}
