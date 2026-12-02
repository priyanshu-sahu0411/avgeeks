import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="footer">
      AVGEEKS · Real platforms use publicly reported figures. Concept platforms are original design studies, not
      in-service aircraft. · <Link href="/credits">3D model credits</Link>
    </footer>
  );
}
