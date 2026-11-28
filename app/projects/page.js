'use client';
import { useState, useEffect, useRef } from 'react';
import portfolioData from '@/data/portfolio.json';
import WorkMorph from '@/components/WorkMorph';
import { sound } from '@/components/SoundEngine';
import { ProjectMedia } from '@/components/ProjectCard';
import ProjectModal from '@/components/ProjectModal';
import Icon, { GitHubMark } from '@/components/Icons';
import './projects.css';

const VISION_IDS = ['gramai', 'weapon-detection', 'pothole', 'polyps'];
const VOICE_IDS = ['fhirflow', 'workverse'];

export default function ProjectsPage() {
  const { projects, personal } = portfolioData;
  const [activeModule, setActiveModule] = useState('vision');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [selectedProject, setSelectedProject] = useState(null);
  const [muted, setMuted] = useState(false);
  const sectionRefs = useRef({});
  const modulesWrapRef = useRef(null);
  const prevModuleRef = useRef('vision');

  const visionProjects = VISION_IDS.map((id) => projects.find((p) => p.id === id)).filter(Boolean);
  const voiceProjects = VOICE_IDS.map((id) => projects.find((p) => p.id === id)).filter(Boolean);
  const brainProjects = projects.filter((p) => !VISION_IDS.includes(p.id) && !VOICE_IDS.includes(p.id));

  const sections = [
    {
      id: 'vision',
      num: '01',
      title: 'Vision',
      serif: 'systems',
      subtitle: 'Optical perception, segmentation, and real-time spatial intelligence.',
      items: visionProjects,
    },
    {
      id: 'voice',
      num: '02',
      title: 'Voice',
      serif: 'interaction',
      subtitle: 'Natural, context-aware speech intake and real-time voice agents.',
      items: voiceProjects,
    },
    {
      id: 'brain',
      num: '03',
      title: 'Brain',
      serif: 'agents',
      subtitle: 'Autonomous multi-agent orchestration, reasoning, and ML pipelines.',
      items: brainProjects,
    },
  ];

  // Unlock audio on first pointer/key interaction
  useEffect(() => {
    const unlock = () => sound.ensure();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    const els = Object.values(sectionRefs.current).filter(Boolean);
    if (!els.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            const mod = en.target.dataset.module;
            if (mod && mod !== prevModuleRef.current) {
              prevModuleRef.current = mod;
              setActiveModule(mod);
              sound.tick();
            }
          }
        });
      },
      { rootMargin: '-30% 0px -45% 0px', threshold: 0 }
    );

    els.forEach((el) => io.observe(el));

    const onScroll = () => {
      const wrap = modulesWrapRef.current;
      if (!wrap) return;
      const r = wrap.getBoundingClientRect();
      const total = Math.max(1, r.height - window.innerHeight * 0.65);
      const prog = Math.min(1, Math.max(0, (window.innerHeight * 0.25 - r.top) / total));
      setScrollProgress(prog);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const scrollToModule = (mod) => {
    prevModuleRef.current = mod;
    setActiveModule(mod);
    sound.tick();
    sectionRefs.current[mod]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleMute = () => {
    const next = !muted;
    sound.muted = next;
    setMuted(next);
    if (!next) sound.tick();
  };

  const openProject = (p) => {
    sound.open();
    setSelectedProject(p);
  };

  return (
    <main>
      <section className="work-head">
        <div className="container hero-in">
          <div className="eyebrow">Work · {projects.length} systems</div>
          <h1 className="h-display">
            Inside the <span className="serif grad-text">architecture</span>
          </h1>
          <p className="lead">
            Scroll through Vision, Voice, and Brain — click any card to inspect the full build.
          </p>
        </div>
      </section>

      <section className="work-shell">
        <div className="container work-grid">
          <aside className="work-parallax-col">
            <WorkMorph
              activeModule={activeModule}
              scrollProgress={scrollProgress}
              muted={muted}
              onToggleMute={toggleMute}
              onSelectModule={scrollToModule}
            />
          </aside>

          <div className="work-modules" ref={modulesWrapRef}>
            {sections.map((sec) => (
              <section
                key={sec.id}
                ref={(el) => {
                  sectionRefs.current[sec.id] = el;
                }}
                data-module={sec.id}
                className={`mod-section ${activeModule === sec.id ? 'is-active' : ''}`}
              >
                <div className="mod-head">
                  <div>
                    <div className="mod-kicker">
                      <span className="mod-dot" aria-hidden="true" />
                      Subsystem {sec.num}
                    </div>
                    <h2 className="mod-title">
                      {sec.title} <span className="serif">{sec.serif}</span>
                    </h2>
                    <p className="mod-sub">{sec.subtitle}</p>
                  </div>
                  <span className="mod-count">{sec.items.length} projects</span>
                </div>

                <div className="mini-grid">
                  {sec.items.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="mini-card"
                      onMouseEnter={() => sound.hover()}
                      onClick={() => openProject(p)}
                    >
                      <div className="mini-media">
                        <ProjectMedia project={p} />
                        <span className="mini-year">{p.year}</span>
                      </div>
                      <div className="mini-body">
                        <h3 className="mini-title">{p.title}</h3>
                        <p className="mini-sub">{p.subtitle}</p>
                        <div className="mini-foot">
                          <div className="mini-tags">
                            {(p.tech_stack || p.tags || []).slice(0, 2).map((t) => (
                              <span key={t} className="mini-tag">
                                {t}
                              </span>
                            ))}
                          </div>
                          <span className="mini-open">
                            Open <Icon name="arrowRight" size={13} />
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))}

            <div>
              <a
                href={personal.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                className="link-arrow"
              >
                <GitHubMark size={14} /> {personal.stats.github_repos}+ repositories on GitHub{' '}
                <Icon name="arrowUpRight" size={14} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {selectedProject && (
        <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
      )}
    </main>
  );
}
