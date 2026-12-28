export default function Footer({ route }) {
  if (['/login', '/register', '/payment'].includes(route)) return null;
  if (route === '/') {
    return (
      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <p className="logo">FitLife</p>
            <address>г. Таганрог, ул. Чехова 99</address>
          </div>
          <div>
            <h2 className="footer-title">Свяжитесь с нами</h2>
            <address>
              <a href="mailto:hello@fitlife.com">hello@fitlife.com</a> | <a href="tel:+78635550194">+7 (863) 555-01-94</a>
            </address>
          </div>
        </div>
        <p className="copyright">© 2026 FitLife. Все права защищены.</p>
      </footer>
    );
  }
  return (
    <footer className="site-footer">
      <p className="copyright">© 2026 FitLife. Все права защищены.</p>
    </footer>
  );
}