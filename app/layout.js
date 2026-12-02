import './globals.css';
import TopBar from '@/components/ui/TopBar';

export const metadata = {
  title: 'AVGEEKS — Aircraft & Air Defence in 3D',
  description:
    'An interactive 3D look at fighter aircraft, attack helicopters, helicopters, airliners, strategic heavy lift and air defence systems.',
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
