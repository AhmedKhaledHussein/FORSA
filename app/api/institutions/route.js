import { NextResponse } from 'next/server';
import { searchEgyptInstitutions, normalizeOpenAlexInstitution, normalizeRorInstitution, normalizeApprovedInstitutionSuggestion } from '../../../lib/profile-directory.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const query = (params.get('q') || '').trim().slice(0, 120);
  const searchTerm = query.replace(/[(),.*%_"]/g, ' ').replace(/\s+/g, ' ').trim();
  const countryCode = (params.get('country') || '').trim().toUpperCase().slice(0, 2);
  const limit = Math.max(1, Math.min(Number(params.get('limit')) || 25, 30));
  const type = (params.get('type') || '').trim().toLowerCase();
  const ownership = (params.get('ownership') || '').trim().toLowerCase();

  const local = searchEgyptInstitutions(query, 500).filter(item => (!countryCode || countryCode === 'EG') && (!type || item.institution_type === type || (type === 'technical' && item.classification.includes('technological'))) && (!ownership || item.ownership === ownership));
  const directoryErrors = [];
  let community = [];
  const supabaseUrl=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(supabaseUrl&&supabaseKey){
    try{
      const communityParams=new URLSearchParams({select:'id,name,country_code,city,institution_type,ownership,website',status:'eq.approved',limit:'500'});
      if(searchTerm.length>=2)communityParams.set('or','(name.ilike.*'+searchTerm+'*,city.ilike.*'+searchTerm+'*)');
      if(countryCode)communityParams.set('country_code','eq.'+countryCode);
      if(type)communityParams.set('institution_type','eq.'+type);
      if(ownership&&ownership!=='unknown')communityParams.set('ownership','eq.'+ownership);
      const communityResponse=await fetch(supabaseUrl+'/rest/v1/institution_suggestions?'+communityParams.toString(),{
        headers:{apikey:supabaseKey,Authorization:'Bearer '+supabaseKey},
        next:{revalidate:300},
        signal:AbortSignal.timeout(6500)
      });
      if(!communityResponse.ok)throw new Error('FORSA directory returned '+communityResponse.status);
      community=(await communityResponse.json()).map(normalizeApprovedInstitutionSuggestion);
    }catch(error){directoryErrors.push('FORSA: '+(error?.message||'temporarily unavailable'))}
  }
  const shouldQueryOpenAlex = searchTerm.length >= 2 || (countryCode.length === 2 && countryCode !== 'EG') || (!query && !countryCode && (!type || type === 'university' || type === 'college') && (!ownership || ownership === 'unknown'));
  let global = [];

  if (shouldQueryOpenAlex) {
    try {
      const api = new URL('https://api.openalex.org/institutions');
      api.searchParams.set('filter', `type:education${countryCode ? `,country_code:${countryCode}` : ''}`);
      api.searchParams.set('per_page', String(Math.min(limit, 25)));
      api.searchParams.set('select', 'id,display_name,display_name_alternatives,display_name_acronyms,country_code,type,homepage_url,image_url,image_thumbnail_url,geo,ror,updated_date');
      if (searchTerm.length >= 2) api.searchParams.set('search', searchTerm);
      else api.searchParams.set('sort', 'works_count:desc');
      const response = await fetch(api, {
        headers: { 'user-agent': 'FORSA Professional Profile Directory/1.0' },
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6500)
      });
      if (!response.ok) throw new Error(`Directory returned ${response.status}`);
      const payload = await response.json();
      global.push(...(payload.results || []).map(normalizeOpenAlexInstitution).filter(item => (!type || type === 'university' || type === 'college') && (!ownership || ownership === 'unknown')));
    } catch (error) {
      directoryErrors.push('OpenAlex: ' + (error?.message || 'temporarily unavailable'));
    }
  }

  // ROR is a second live global index. Its education type includes universities
  // and similar research/education institutions; it does not certify ownership.
  if (searchTerm.length >= 2 && (!ownership || ownership === 'unknown')) {
    try {
      const api = new URL('https://api.ror.org/v2/organizations');
      api.searchParams.set('query.advanced', searchTerm);
      api.searchParams.set('filter', 'types:education' + (countryCode ? ',locations.geonames_details.country_code:' + countryCode : ''));
      api.searchParams.set('page', '1');
      const response = await fetch(api, {
        headers: { 'user-agent': 'FORSA Professional Profile Directory/1.0' },
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6500)
      });
      if (!response.ok) throw new Error('Directory returned ' + response.status);
      const payload = await response.json();
      const records = (payload.items || []).map(normalizeRorInstitution).filter(item =>
        (!countryCode || item.country_code === countryCode) &&
        (!type || item.institution_type === type || (type === 'college' && item.institution_type === 'university'))
      );
      global.push(...records);
    } catch (error) {
      directoryErrors.push('ROR: ' + (error?.message || 'temporarily unavailable'));
    }
  }

  const seen = new Set();
  const results = [];
  for (const record of [...local, ...community, ...global]) {
    const key = `${record.country_code}:${String(record.name || '').normalize('NFKC').toLocaleLowerCase().replace(/[\sـ]+/g, ' ').trim()}`;
    if (!record.name || seen.has(key)) continue;
    seen.add(key);
    results.push(record);
    if (results.length >= limit) break;
  }

  return NextResponse.json({
    results,
    count: results.length,
    directoryError: directoryErrors.join(' · '),
    sources: [...new Set(results.map(item=>item.source))],
    sourceNote: 'Egypt entries are drawn from official SCU lists. FORSA-approved suggestions are reviewed submissions. Global entries are OpenAlex/ROR discovery records; ownership and accreditation are not inferred from these records.'
  }, { headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600' } });
}
