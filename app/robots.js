export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: 'https://avgeeks.vercel.app/sitemap.xml',
  };
}
