import Link from 'next/link';

export const metadata = { title: 'Page not found — Gowtham D' };

export default function NotFound() {
  return (
    <main>
      <section className="page-head" style={{ minHeight: '78vh', display: 'flex', alignItems: 'center' }}>
        <div className="hero-aurora" aria-hidden="true" style={{ height: '100%' }} />
        <div className="container hero-in" style={{ textAlign: 'center' }}>
          <div className="eyebrow" style={{ justifyContent: 'center' }}>Error 404</div>
          <h1 className="h-display">
            This route was <span className="serif grad-text">hallucinated.</span>
          </h1>
          <p className="lead" style={{ margin: '0 auto 32px' }}>
            The page you&apos;re looking for doesn&apos;t exist — but plenty of real projects do.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/" className="btn btn-primary">
              Back home <span className="arrow">→</span>
            </Link>
            <Link href="/projects" className="btn btn-outline">
              See my work
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
