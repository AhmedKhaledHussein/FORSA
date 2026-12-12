'use client';
import {useMemo, useRef, useState} from 'react';
import {AdminIcon} from './admin-icon';

// Bulk import of opportunities from a CSV file. Every row is saved as a draft:
// nothing reaches the public site until an admin verifies the official source
// and publishes it from the normal editor.

const CATEGORIES = ['scholarship', 'internship', 'job', 'course', 'program', 'competition'];
const CATEGORY_ALIASES = {
  scholarship: 'scholarship', scholarships: 'scholarship', 'منحة': 'scholarship', 'منح': 'scholarship', 'منحة دراسية': 'scholarship',
  internship: 'internship', internships: 'internship', 'تدريب': 'internship', 'تدريبات': 'internship',
  job: 'job', jobs: 'job', 'وظيفة': 'job', 'وظائف': 'job',
  course: 'course', courses: 'course', 'كورس': 'course', 'كورسات': 'course', 'دورة': 'course', 'دورات': 'course',
  program: 'program', programs: 'program', 'برنامج': 'program', 'برامج': 'program',
  competition: 'competition', competitions: 'competition', 'مسابقة': 'competition', 'مسابقات': 'competition',
};
const COLUMNS = [
  ['title', ['title', 'العنوان', 'عنوان الفرصة'], true],
  ['organization', ['organization', 'الجهة', 'الجهة المانحة', 'المنظمة'], true],
  ['category', ['category', 'النوع', 'التصنيف'], true],
  ['summary', ['summary', 'description', 'الوصف', 'الملخص'], true],
  ['official_url', ['official_url', 'url', 'link', 'الرابط', 'الرابط الرسمي'], true],
  ['country', ['country', 'الدولة'], false],
  ['deadline_at', ['deadline', 'deadline_at', 'الموعد النهائي', 'آخر موعد'], false],
  ['eligibility', ['eligibility', 'الأهلية', 'الشروط'], false],
  ['required_country', ['required_country', 'الدولة المطلوبة'], false],
  ['required_education', ['required_education', 'المؤهل المطلوب', 'المرحلة الدراسية'], false],
  ['required_major', ['required_major', 'التخصص المطلوب'], false],
  ['required_skills', ['required_skills', 'المهارات المطلوبة'], false],
  ['required_languages', ['required_languages', 'اللغات المطلوبة'], false],
  ['minimum_experience_years', ['minimum_experience_years', 'سنوات الخبرة'], false],
];
const MAX_ROWS = 500;
const BATCH = 50;

export function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  const input = String(text || '').replace(/^﻿/, '');
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field === '') quoted = true;
    else if (char === ',' || char === ';' || char === '\t') { row.push(field); field = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i += 1;
      row.push(field); field = '';
      if (row.some(cell => cell.trim() !== '')) rows.push(row);
      row = [];
    } else field += char;
  }
  row.push(field);
  if (row.some(cell => cell.trim() !== '')) rows.push(row);
  return rows;
}

const norm = value => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');

export function mapHeaders(header) {
  const found = {};
  header.forEach((name, index) => {
    const key = norm(name);
    const column = COLUMNS.find(([, aliases]) => aliases.some(alias => norm(alias) === key));
    if (column && found[column[0]] === undefined) found[column[0]] = index;
  });
  return found;
}

export function validateRow(cells, headerMap, ar = false) {
  const t = (en, arText) => ar ? arText : en;
  const value = key => headerMap[key] === undefined ? '' : String(cells[headerMap[key]] ?? '').trim();
  const errors = [];
  const record = {status: 'draft', last_verified_at: null};
  for (const [key, , required] of COLUMNS) {
    const raw = value(key);
    if (required && !raw) errors.push(t('Missing ', 'حقل مطلوب: ') + key);
    record[key] = raw;
  }
  if (record.title.length > 200) errors.push(t('Title is longer than 200 characters', 'العنوان أطول من 200 حرف'));
  if (record.organization.length > 200) errors.push(t('Organization is longer than 200 characters', 'اسم الجهة أطول من 200 حرف'));
  if (record.summary.length > 10000) errors.push(t('Summary is too long', 'الوصف طويل جدًا'));
  if (record.category) {
    const category = CATEGORY_ALIASES[norm(record.category)];
    if (category) record.category = category; else errors.push(t('Unknown category: ', 'نوع غير معروف: ') + record.category);
  }
  if (record.official_url && (!/^https:\/\/\S+$/.test(record.official_url) || record.official_url.length > 2048)) {
    errors.push(t('Official link must start with https://', 'يجب أن يبدأ الرابط الرسمي بـ https://'));
  }
  if (record.deadline_at) {
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(record.deadline_at) ? new Date(record.deadline_at + 'T23:59:00') : new Date(record.deadline_at);
    if (Number.isNaN(parsed.getTime())) errors.push(t('Deadline must be a date like 2027-03-31', 'يجب أن يكون الموعد تاريخًا مثل 2027-03-31'));
    else record.deadline_at = parsed.toISOString();
  } else record.deadline_at = null;
  if (record.minimum_experience_years !== '') {
    const years = Number(record.minimum_experience_years);
    if (!Number.isFinite(years) || years < 0 || years > 60) errors.push(t('Experience years must be a number', 'يجب أن تكون سنوات الخبرة رقمًا'));
    else record.minimum_experience_years = years;
  } else record.minimum_experience_years = null;
  return {record, errors};
}

const TEMPLATE = [
  'title,organization,category,summary,official_url,country,deadline,eligibility,required_education,required_languages',
  '"Example Scholarship 2027","Example University",scholarship,"Fully funded master\'s scholarship.","https://example.org/scholarship","Germany",2027-03-31,"Bachelor degree holders",bachelor,English',
].join('\n');

export default function OpportunityImport({db, t, ar, onClose, onDone}) {
  const input = useRef(null);
  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [savedCount, setSavedCount] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const rows = useMemo(() => {
    if (!parsed) return [];
    const [header, ...body] = parsed;
    const headerMap = mapHeaders(header);
    return body.slice(0, MAX_ROWS).map((cells, index) => ({line: index + 2, ...validateRow(cells, headerMap, ar)}));
  }, [parsed, ar]);
  const missingColumns = useMemo(() => {
    if (!parsed) return [];
    const headerMap = mapHeaders(parsed[0]);
    return COLUMNS.filter(([key, , required]) => required && headerMap[key] === undefined).map(([key]) => key);
  }, [parsed]);
  const valid = rows.filter(row => !row.errors.length);
  const invalid = rows.filter(row => row.errors.length);
  const tooMany = parsed && parsed.length - 1 > MAX_ROWS;

  async function readFile(file) {
    setError(''); setResult(null); setParsed(null); setSavedCount(0); setFileName(file?.name || '');
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError(t('The file is larger than 5 MB.', 'حجم الملف أكبر من 5 ميجابايت.')); return; }
    const text = await file.text();
    const table = parseCsv(text);
    if (table.length < 2) { setError(t('The file has no data rows.', 'لا يحتوي الملف على صفوف بيانات.')); return; }
    setParsed(table);
  }

  function downloadTemplate() {
    const blob = new Blob(['﻿' + TEMPLATE], {type: 'text/csv;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'forsa-opportunities-template.csv';
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importRows() {
    if (!valid.length || busy) return;
    setBusy(true); setError('');
    let saved = savedCount;
    setProgress(saved);
    try {
      for (let start = saved; start < valid.length; start += BATCH) {
        const batch = valid.slice(start, start + BATCH).map(row => row.record);
        const response = await db.from('opportunities').insert(batch).select('id');
        if (response.error) throw response.error;
        saved += response.data?.length || 0;
        setSavedCount(saved);
        setProgress(saved);
      }
      setResult({saved});
      onDone?.();
    } catch (failure) {
      setResult({saved});
      setError(t('Import stopped: ', 'توقّف الاستيراد: ') + (failure?.message || String(failure)));
    } finally {
      setBusy(false);
    }
  }

  return <div className="admin-import" role="dialog" aria-modal="true" aria-labelledby="admin-import-title">
    <div className="admin-import-card">
      <header>
        <div><h2 id="admin-import-title"><AdminIcon name="download"/>{t('Import opportunities from CSV', 'استيراد فرص من ملف CSV')}</h2>
          <p>{t('Rows are saved as drafts. Review each one against its official source before publishing.', 'تُحفظ كل الصفوف كمسودات. راجع كل فرصة على مصدرها الرسمي قبل النشر.')}</p></div>
        <button type="button" className="admin-icon-button" onClick={onClose} aria-label={t('Close', 'إغلاق')} disabled={busy}><AdminIcon name="close"/></button>
      </header>
      <div className="admin-import-steps">
        <button type="button" className="admin-button secondary" onClick={downloadTemplate}><AdminIcon name="file"/>{t('Download template', 'تحميل نموذج الملف')}</button>
        <button type="button" className="admin-button primary" onClick={() => input.current?.click()} disabled={busy}><AdminIcon name="plus"/>{fileName ? t('Choose another file', 'اختيار ملف آخر') : t('Choose CSV file', 'اختيار ملف CSV')}</button>
        <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={event => readFile(event.target.files?.[0])}/>
        {fileName && <span className="admin-import-file">{fileName}</span>}
      </div>
      <p className="admin-import-help">{t('Required columns: title, organization, category, summary, official_url. Optional: country, deadline (YYYY-MM-DD), eligibility, required_education, required_major, required_skills, required_languages, minimum_experience_years. Arabic column names and categories also work. Excel: save as "CSV UTF-8".', 'الأعمدة المطلوبة: title و organization و category و summary و official_url. الأعمدة الاختيارية: country و deadline (بصيغة YYYY-MM-DD) و eligibility و required_education و required_major و required_skills و required_languages و minimum_experience_years. يمكن أيضًا كتابة أسماء الأعمدة والأنواع بالعربية. عند الحفظ من Excel اختر "CSV UTF-8".')}</p>
      {error && <div className="admin-notice error">{error}</div>}
      {missingColumns.length > 0 && <div className="admin-notice error">{t('Missing required columns: ', 'أعمدة مطلوبة ناقصة: ') + missingColumns.join(', ')}</div>}
      {tooMany && <div className="admin-notice warning">{t('Only the first 500 rows are read. Split larger files.', 'تتم قراءة أول 500 صف فقط. قسّم الملفات الأكبر.')}</div>}
      {rows.length > 0 && <>
        <div className="admin-import-summary">
          <span className="ok"><b>{valid.length}</b> {t('ready to import', 'جاهزة للاستيراد')}</span>
          <span className="bad"><b>{invalid.length}</b> {t('with errors (skipped)', 'بها أخطاء (سيتم تخطيها)')}</span>
        </div>
        <div className="admin-table-scroll admin-import-table">
          <table className="admin-table"><thead><tr><th>{t('Line', 'السطر')}</th><th>{t('Title', 'العنوان')}</th><th>{t('Organization', 'الجهة')}</th><th>{t('Category', 'النوع')}</th><th>{t('Status', 'الحالة')}</th></tr></thead>
            <tbody>{rows.slice(0, 200).map(row => <tr key={row.line} className={row.errors.length ? 'has-error' : ''}>
              <td>{row.line}</td><td>{row.record.title || '—'}</td><td>{row.record.organization || '—'}</td><td>{row.record.category || '—'}</td>
              <td>{row.errors.length ? <span className="admin-import-error">{row.errors.join(' · ')}</span> : <span className="admin-import-ok">{t('Ready', 'جاهزة')}</span>}</td>
            </tr>)}</tbody></table>
        </div>
      </>}
      {result && !error && <div className="admin-notice success">{t('Imported ', 'تمت إضافة ') + result.saved + t(' opportunities as drafts.', ' فرصة كمسودات.')}</div>}
      <footer>
        <button type="button" className="admin-button secondary" onClick={onClose} disabled={busy}>{result ? t('Done', 'تم') : t('Cancel', 'إلغاء')}</button>
        <button type="button" className="admin-button primary" onClick={importRows} disabled={busy || !valid.length || missingColumns.length > 0 || Boolean(result && !error)}>
          {busy ? t('Importing… ', 'جاري الاستيراد… ') + progress + '/' + valid.length : savedCount ? t('Continue import', 'متابعة الاستيراد') + ' (' + (valid.length - savedCount) + ')' : t('Import ', 'استيراد ') + valid.length + t(' as drafts', ' كمسودات')}
        </button>
      </footer>
    </div>
  </div>;
}

export {CATEGORIES};
