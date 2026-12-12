import Home from './home-client';

export const metadata = {
  title: 'Page not found | FORSA',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return <Home initialPath="/__not-found" />;
}
