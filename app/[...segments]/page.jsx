import Home from '../page';
export default async function RoutedPage({params,searchParams}){const {segments}=await params;const q=await searchParams;const search=new URLSearchParams();for(const [k,v] of Object.entries(q||{})){if(typeof v==='string')search.set(k,v)}return <Home initialPath={'/'+segments.map(encodeURIComponent).join('/')+(search.size?'?'+search.toString():'')}/>}
