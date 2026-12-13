import fs from 'node:fs/promises';

const fetchText = async url => {
  const response = await fetch(url, { headers: { 'user-agent': 'FORSA-Profile-Directory/1.0' } });
  if (!response.ok) throw new Error(`Could not fetch ${url}: ${response.status}`);
  return response.text();
};
const decode = value => value.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/\s+/g, ' ').trim();
const headings = html => [...html.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map(match => decode(match[1])).filter(name => name.length > 2);

const [enRaw, arRaw, privateUniversitiesHtml, privateInstitutesHtml] = await Promise.all([
  fetchText('https://raw.githubusercontent.com/umpirsky/country-list/master/data/en/country.json'),
  fetchText('https://raw.githubusercontent.com/umpirsky/country-list/master/data/ar/country.json'),
  fetchText('https://scu.eg/accredited-private-universities/'),
  fetchText('https://scu.eg/private-institutes/')
]);
const en = JSON.parse(enRaw), ar = JSON.parse(arRaw);
const countries = Object.entries(en).map(([code, name_en]) => ({ code, name_en, name_ar: ar[code] || name_en })).sort((a,b)=>a.name_en.localeCompare(b.name_en));
await fs.writeFile('data/countries.json', JSON.stringify(countries));

const records = [];
const checkedAt = new Date().toISOString().slice(0,10);
const add = (name_ar, name_en, institution_type, ownership, classification, aliases = [], source_url = 'https://scu.eg/') => {
  if (!name_ar && !name_en) return;
  const name = name_ar || name_en;
  records.push({ id: `EG:${records.length + 1}`, country_code: 'EG', country_name_en: 'Egypt', country_name_ar: 'مصر', name, name_ar: name_ar || '', name_en: name_en || '', aliases, institution_type, ownership, classification, recognition_status: 'officially_listed', source: source_url.includes('scu.eg') ? 'Supreme Council of Universities' : 'Egypt State Information Service', source_url, checked_at: checkedAt });
};

const publicUniversities = [
['جامعة القاهرة','Cairo University'],['جامعة الإسكندرية','Alexandria University'],['جامعة عين شمس','Ain Shams University'],['جامعة أسيوط','Assiut University'],['جامعة طنطا','Tanta University'],['جامعة المنصورة','Mansoura University'],['جامعة الزقازيق','Zagazig University'],['جامعة العاصمة','Capital University'],['جامعة المنيا','Minia University'],['جامعة المنوفية','Menoufia University'],['جامعة قناة السويس','Suez Canal University'],['جامعة قنا','South Valley University'],['جامعة بني سويف','Beni Suef University'],['جامعة الفيوم','Fayoum University'],['جامعة بنها','Banha University'],['جامعة كفر الشيخ','Kafrelsheikh University'],['جامعة سوهاج','Sohag University'],['جامعة بورسعيد','Port Said University'],['جامعة دمنهور','Damanhour University'],['جامعة أسوان','Aswan University'],['جامعة دمياط','Damietta University'],['جامعة السويس','Suez University'],['جامعة مدينة السادات','Sadat City University'],['جامعة العريش','Arish University'],['جامعة الوادي الجديد','New Valley University'],['جامعة مطروح','Matrouh University'],['جامعة الأقصر','Luxor University'],['جامعة الغردقة','Hurghada University']
];
for (const [arName,enName] of publicUniversities) add(arName,enName,'university','public','public_university', arName==='جامعة العاصمة'?['جامعة حلوان','Helwan University']:[], 'https://sis.gov.eg/en/egyptians-abroad-portal/education/university-education/updated-list-of-accredited-higher-education-institutions/');

const nationalUniversities = [
['جامعة الملك سلمان الدولية','King Salman International University'],['جامعة العلمين الدولية','El Alamein International University'],['جامعة الجلالة','Galala University'],['جامعة المنصورة الجديدة','New Mansoura University'],['الجامعة المصرية للتعلم الإلكتروني الأهلية','The Egyptian E-Learning National University'],['جامعة النيل الأهلية','Nile National University'],['الجامعة الأهلية الفرنسية في مصر','French University in Egypt'],['جامعة مصر للمعلوماتية','Egypt University of Informatics'],['جامعة حلوان الأهلية','Helwan National University'],['جامعة المنصورة الأهلية','Mansoura National University'],['جامعة بنها الأهلية','Banha National University'],['جامعة المنوفية الأهلية','Menoufia National University'],['جامعة بني سويف الأهلية','Beni Suef National University'],['جامعة أسيوط الأهلية','Assiut National University'],['جامعة جنوب الوادي الأهلية','South Valley National University'],['جامعة المنيا الأهلية','Minia National University'],['جامعة شرق بورسعيد الأهلية','East Port Said National University'],['جامعة الإسكندرية الأهلية','Alexandria National University'],['جامعة الزقازيق الأهلية','Zagazig National University'],['جامعة الإسماعيلية الجديدة الأهلية','New Ismailia National University'],['جامعة السويس الأهلية','Suez National University'],['جامعة دمنهور الأهلية','Damanhour National University'],['جامعة القاهرة الأهلية','Cairo National University'],['جامعة عين شمس الأهلية','Ain Shams National University'],['جامعة سوهاج الأهلية','Sohag National University'],['جامعة كفر الشيخ الأهلية','Kafrelsheikh National University'],['جامعة الوادي الجديد الأهلية','New Valley National University'],['جامعة الفيوم الأهلية','Fayoum National University'],['جامعة طنطا الأهلية','Tanta National University'],['جامعة الأقصر الأهلية','Luxor National University'],['جامعة دمياط الأهلية','Damietta National University'],['جامعة مدينة السادات الأهلية','Sadat City National University']
];
for (const [arName,enName] of nationalUniversities) add(arName,enName,'university','national','national_university',[], 'https://sis.gov.eg/ar/مصر/المجتمع/التعليم/القوائم-المحدثة-لمؤسسات-التعليم-العالي-المعتمدة-بجمهورية-مصر-العربية/');

const privateHeading = headings(privateUniversitiesHtml).slice(1).filter(name => !['التسجيل للحصول على أحدث الأخبار','روابط هامة','الأنظمة','انتقل للأعلى'].includes(name));
for (const name of privateHeading) add(name,'','university','private','private_university',[], 'https://scu.eg/accredited-private-universities/');

const techGovernment = [
['جامعة القاهرة الجديدة التكنولوجية','New Cairo Technological University'],['جامعة الدلتا التكنولوجية','Delta Technological University'],['جامعة برج العرب التكنولوجية','Borg El Arab Technological University'],['جامعة بني سويف التكنولوجية','Beni Suef Technological University'],['جامعة 6 أكتوبر التكنولوجية','October 6 Technological University'],['جامعة شرق بورسعيد التكنولوجية','East Port Said Technological University'],['جامعة سمنود التكنولوجية','Samanoud Technological University'],['جامعة طيبة التكنولوجية','Thebes Technological University'],['جامعة أسيوط التكنولوجية','Assiut Technological University'],['جامعة الفيوم التكنولوجية الدولية','Fayoum International Technological University'],['جامعة حلوان التكنولوجية الدولية','Helwan International Technological University'],['جامعة أسيوط التكنولوجية الدولية','Assiut International Technological University']
];
for (const [arName,enName] of techGovernment) add(arName,enName,'university','public','government_technological_university',[], 'https://sis.gov.eg/ar/بوابة-معلومات-للمصريين-بالخارج/التعليم/التعليم-الجامعي/الكليات-التكنولوجية-والمعاهد-الخاصة/');
for (const [arName,enName] of [['جامعة السويدي للتكنولوجيا','El Sewedy University of Technology'],['جامعة ساكسوني مصر للتكنولوجيا','Saxony Egypt University for Applied Sciences and Technology']]) add(arName,enName,'university','private','private_technological_university',[], 'https://sis.gov.eg/ar/بوابة-معلومات-للمصريين-بالخارج/التعليم/التعليم-الجامعي/الكليات-التكنولوجية-والمعاهد-الخاصة/');

const privateInstituteHeadings = headings(privateInstitutesHtml).slice(1).filter(name => !['التسجيل للحصول على أحدث الأخبار','روابط هامة','الأنظمة','انتقل للأعلى'].includes(name));
for (const name of privateInstituteHeadings) {
  const academy = /أكاديمية|الاكاديمية/i.test(name);
  add(name,'',academy?'academy':'institute','private',academy?'private_academy':'private_higher_institute',[], 'https://scu.eg/private-institutes/');
}

const seen = new Map();
for (const record of records) {
  const key = `${record.country_code}:${(record.name_ar || record.name_en || record.name).normalize('NFKC').replace(/[\sـ]+/g,' ').trim().toLowerCase()}`;
  if (!seen.has(key)) seen.set(key, record);
}
const egyptInstitutions = [...seen.values()];
await fs.writeFile('data/egypt-institutions.json', JSON.stringify(egyptInstitutions));
await fs.writeFile('data/profile-directory-sources.json', JSON.stringify({updated_at:'2026-12-12',sources:[{name:'Supreme Council of Universities — Accredited private universities',url:'https://scu.eg/accredited-private-universities/',coverage:'Private universities in Egypt',status:'official_list'},{name:'Supreme Council of Universities — Accredited private institutes',url:'https://scu.eg/private-institutes/',coverage:'Accredited private higher institutes and academies in Egypt',status:'official_list'},{name:'Egypt State Information Service — Updated accredited higher education institutions',url:'https://sis.gov.eg/en/egyptians-abroad-portal/education/university-education/updated-list-of-accredited-higher-education-institutions/',coverage:'Public, national, technological and other higher education categories in Egypt',status:'official_list'},{name:'OpenAlex Institutions API',url:'https://api.openalex.org/institutions',coverage:'Global academic institution discovery; not an accreditation register',status:'open_directory'},{name:'WHED — World Higher Education Database',url:'https://www.whed.net/',coverage:'Reference for internationally recognized degree-granting institutions; manual verification',status:'verification_reference'},{name:'Umpirsky Country List',url:'https://github.com/umpirsky/country-list',coverage:'ISO country names in English and Arabic',license:'MIT'}]}));
console.log(JSON.stringify({countries:countries.length,egyptInstitutions:egyptInstitutions.length,privateUniversities:privateHeading.length,privateInstitutes:privateInstituteHeadings.length,publicUniversities:publicUniversities.length,nationalUniversities:nationalUniversities.length,governmentTech:techGovernment.length,egyptByType:egyptInstitutions.reduce((a,x)=>(a[x.classification]=(a[x.classification]||0)+1,a),{})},null,2));
