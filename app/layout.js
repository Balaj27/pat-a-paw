import './interactions.css';
import './page-transitions.css';
import './brand.css';

export default function RootLayout({ children }) {
  return (
    <html lang="en" dir="ltr">
      <body className="pat-a-cat-site">{children}</body>
    </html>
  );
}
