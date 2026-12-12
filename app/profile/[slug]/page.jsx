import PublicProfile from './public-profile';

export const dynamic = 'force-dynamic';

export async function generateMetadata({params}) {
  const {slug} = await params;
  return {title: 'Professional Profile | FORSA', description: 'Professional profile on FORSA.', alternates: {canonical: '/profile/' + encodeURIComponent(slug)}};
}

export default async function PublicProfilePage({params}) {
  const {slug} = await params;
  return <PublicProfile slug={slug} />;
}
