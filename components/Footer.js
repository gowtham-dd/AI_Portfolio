import { LogoMark } from '@/components/Logo';
import Icon, { GitHubMark } from '@/components/Icons';
import portfolioData from '@/data/portfolio.json';

export default function Footer() {
  const { socials, email } = portfolioData.personal;
  return (
    <footer className="footer">
      <div className="container footer-row">
        <span className="footer-brand">
          <LogoMark size={26} /> © {new Date().getFullYear()} Gowtham D
        </span>
        <div className="footer-links">
          <a href={socials.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <GitHubMark size={17} />
          </a>
          <a href={socials.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
            <Icon name="linkedin" size={18} />
          </a>
          <a href={`mailto:${email}`} aria-label="Email">
            <Icon name="mail" size={18} />
          </a>
        </div>
      </div>
    </footer>
  );
}
