import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';

export default function SiteLayout({ children }) {
  return (
    <div className="site-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Header />
      <main id="main-content">{children}</main>
      <Footer />
    </div>
  );
}
