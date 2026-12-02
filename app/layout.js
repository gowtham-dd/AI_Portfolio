import './globals.css';
import './story.css';
import './fx.css';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import RevealObserver from '@/components/RevealObserver';
import ScrollFX from '@/components/ScrollFX';
import RobotPrefetch from '@/components/RobotPrefetch';

export const metadata = {
  title: 'Gowtham D — AI Engineer',
  description: 'AI Engineer building agentic AI systems, LLM applications and production-grade ML — LangGraph, RAG, computer vision and MLOps.',
  keywords: ['AI Engineer', 'Agentic AI', 'LangGraph', 'RAG', 'MLOps', 'Gowtham D', 'FastAPI', 'Next.js'],
  authors: [{ name: 'Gowtham D' }],
};

export const viewport = {
  themeColor: '#f7f7f4',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Inter+Tight:wght@500;600;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <div className="page-bg" aria-hidden="true" />
        <Nav />
        {children}
        <Footer />
        <RevealObserver />
        <ScrollFX />
        <RobotPrefetch />
      </body>
    </html>
  );
}
