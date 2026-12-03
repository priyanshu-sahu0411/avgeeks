import './globals.css';
import TopBar from '@/components/ui/TopBar';

const DESCRIPTION =
  'An interactive 3D look at fighter aircraft, attack helicopters, helicopters, airliners, strategic heavy lift and air defence systems.';

export const metadata = {
  metadataBase: new URL('https://avgeeks.vercel.app'),
  title: 'AVGEEKS — Aircraft & Air Defence in 3D',
  description: DESCRIPTION,
  openGraph: {
    title: 'AVGEEKS — Aircraft & Air Defence in 3D',
    description: DESCRIPTION,
    images: [{ url: '/og/su30.jpg', width: 1200, height: 630, alt: 'Su-30MKI rendered in Blender' }],
  },
  twitter: { card: 'summary_large_image', images: ['/og/su30.jpg'] },
};

export const viewport = {
  themeColor: '#05080d',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <TopBar />
        {children}
      </body>
    </html>
  );
}
