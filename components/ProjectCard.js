'use client';
import Tilt from '@/components/Tilt';
import Icon, { GitHubMark } from '@/components/Icons';

export const categoryIcon = {
  'Agentic AI': 'agents',
  'Generative AI': 'sparkle',
  'Computer Vision': 'eye',
  'NLP + Security': 'shield',
  'ML & DL': 'cpu',
};

const palettes = {
  'Agentic AI': ['#4f46e5', '#7c3aed'],
  'Generative AI': ['#7c3aed', '#db2777'],
  'Computer Vision': ['#0d9488', '#0284c7'],
  'NLP + Security': ['#ea580c', '#dc2626'],
  'ML & DL': ['#0284c7', '#4f46e5'],
};

// Fallback cover for a project without an image.
export function CoverArt({ project }) {
  const [a, b] = palettes[project.category] || ['#4f46e5', '#7c3aed'];
  return (
    <div className="cover-art" style={{ background: `radial-gradient(120% 120% at 100% 0%, ${b} 0%, ${a} 55%, #1e1b4b 120%)` }}>
      <span className="cover-icon">
        <Icon name={categoryIcon[project.category] || 'cpu'} size={56} stroke={1.4} />
      </span>
      <span className="cover-mono">{project.category} · {project.year}</span>
      <span className="cover-title">{project.title}</span>
    </div>
  );
}

export function ProjectMedia({ project }) {
  return project.image ? <img src={project.image} alt={project.title} loading="lazy" /> : <CoverArt project={project} />;
}

export default function ProjectCard({ project: p, onOpen, delay = 0 }) {
  return (
    <div data-reveal style={{ '--delay': `${delay}s` }}>
      <Tilt
        className="card p-card"
        max={5}
        onClick={() => onOpen(p)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(p))}
        aria-label={`Open ${p.title}`}
      >
        <div className="p-media">
          <span className="tag p-cat">{p.category}</span>
          {p.demo && <span className="tag p-live">Live</span>}
          <ProjectMedia project={p} />
        </div>
        <div className="p-body">
          <h3 className="h-card">{p.title}</h3>
          <div className="p-sub">{p.subtitle}</div>
          <div className="p-tags">
            {p.tags.slice(0, 4).map((t) => (
              <span key={t} className="tag">{t}</span>
            ))}
          </div>
          <div className="p-foot">
            <span className="p-year">{p.year}</span>
            <div className="p-links">
              <a href={p.github} target="_blank" rel="noopener noreferrer" className="icon-btn" onClick={(e) => e.stopPropagation()} aria-label={`${p.title} source on GitHub`}>
                <GitHubMark size={14} /> Code
              </a>
              <span className="icon-btn solid">
                {p.playground ? 'Try lab' : 'Details'} <Icon name="arrowRight" size={14} />
              </span>
            </div>
          </div>
        </div>
      </Tilt>
    </div>
  );
}
