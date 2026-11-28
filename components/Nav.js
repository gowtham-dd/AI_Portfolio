'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from '@/components/Logo';
import Icon from '@/components/Icons';
import portfolioData from '@/data/portfolio.json';

const links = [
  { href: '/', label: 'Story' },
  { href: '/projects', label: 'Work' },
  { href: '/contact', label: 'Contact' },
];

export default function Nav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="nav-wrap">
      <nav className={`nav ${scrolled ? 'scrolled' : ''}`} aria-label="Main">
        <Link href="/" aria-label="Gowtham D — home">
          <Logo />
        </Link>
        <ul className={`nav-links ${menuOpen ? 'open' : ''}`}>
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={pathname === l.href ? 'active' : ''}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="nav-right">
          <a href={portfolioData.personal.resume} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm nav-resume">
            Résumé <Icon name="arrowUpRight" size={14} />
          </a>
          <button className={`menu-toggle ${menuOpen ? 'active' : ''}`} onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu" aria-expanded={menuOpen}>
            <span />
            <span />
            <span />
          </button>
        </div>
      </nav>
    </div>
  );
}
