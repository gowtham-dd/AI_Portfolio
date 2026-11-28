'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import portfolioData from '@/data/portfolio.json';
import NeuralSphere from '@/components/NeuralSphere';
import Tilt from '@/components/Tilt';
import Counter from '@/components/Counter';
import Guide from '@/components/Guide';
import Toolkit from '@/components/Toolkit';
import Icon, { GitHubMark } from '@/components/Icons';
import { ProjectMedia, categoryIcon } from '@/components/ProjectCard';
import ProjectModal from '@/components/ProjectModal';
import CertificateModal from '@/components/CertificateModal';

const roles = ['agentic AI systems', 'LLM applications', 'RAG pipelines', 'vision models'];
const steps = (p) => (!p.architecture ? [] : (p.architecture.includes(':') ? p.architecture.split(':').slice(1).join(':') : p.architecture).split(/→|->/).map((s) => s.trim()));
const thumb = (h) => h.coverImage || h.image || null;
const cert = (h) => h.certificateImage || h.image || null;

// the strongest single result per internship
const highlight = {
  'ai-intern-noukha': 'LangGraph multi-agent systems: −32% LLM latency, −20% compute cost, 5,000+ daily requests at 99.9% uptime.',
  'ai-intern-pixelcognitix': 'Scraping and classification agents with n8n + Python — 2.5M rows ingested, 15+ hours saved each week.',
  'app-ai-intern-alesa': 'Backend APIs for two production apps (Noulez, SnagNinja) — 40% faster database reads.',
  'app-ai-intern-pyroguards': 'XGBoost phishing-URL classifier at 98.4% accuracy, served by FastAPI + Docker at 95 ms.',
};

const lines = {
  workverse: 'Workverse — describe a job in plain words, even by voice, and it builds a team of AI workers.',
  fhirflow: 'Hospital claims. Let me open it up: five agents hand the work to each other.',
  fintechos: 'Trading strategies that look great on paper and fail live. This one catches them.',
  neoverse: 'This one won a Best Paper award. It watches Telegram and Reddit for trafficking.',
  gramai: 'GramAI — drone images in, a rural tax audit out. It maps every building from the sky.',
  'pr-reviewer': 'An agent that reviews pull requests like a teammate. You can install it today.',
};

const numberWords = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];

function Hud() {
  return (
    <>
      <i className="hud tl" aria-hidden="true" />
      <i className="hud tr" aria-hidden="true" />
      <i className="hud bl" aria-hidden="true" />
      <i className="hud br" aria-hidden="true" />
    </>
  );
}

// circuit trace that draws itself as it scrolls through the viewport
function Circuit({ flip }) {
  return (
    <div className={`circuit ${flip ? 'flip' : ''}`} data-fx aria-hidden="true">
      <svg viewBox="0 0 1200 90" preserveAspectRatio="none" width="100%" height="90">
        <path pathLength="1" d="M0 45 H260 L290 15 H520 L550 45 H760 L790 75 H980 L1010 45 H1200" />
        <path pathLength="1" className="c2" d="M120 45 V80 H380 M640 45 V8 H900" />
      </svg>
      <span className="node" style={{ left: '24%' }} />
      <span className="node" style={{ left: '45%' }} />
      <span className="node" style={{ left: '66%' }} />
      <span className="node" style={{ left: '84%' }} />
    </div>
  );
}

export default function Home() {
  const { personal, projects, hackathons, experience, education } = portfolioData;
  const [roleIdx, setRoleIdx] = useState(0);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedCert, setSelectedCert] = useState(null);
  const [copied, setCopied] = useState(false);
  const visualRef = useRef(null);

  const missions = projects.filter((p) => p.mission).sort((a, b) => a.mission - b.mission);
  const more = projects.filter((p) => !p.mission);
  const awards = hackathons.filter((h) => !h.hidden);
  const awardsFor = (id) => awards.filter((h) => h.project_id === id);
  const wall = awards.filter((h) => !missions.some((m) => m.id === h.project_id));
  const podiums = awards.filter((h) => /1st|2nd|3rd/i.test(h.result)).length;
  const internships = experience.filter((e) => e.type === 'Internship');
  const gdg = experience.filter((e) => e.org.startsWith('GDGoC'));
  const spork = experience.find((e) => e.org === 'Literate Spork');
  const cols = [0, 1, 2].map((c) => wall.filter((_, i) => i % 3 === c));

  useEffect(() => {
    const id = setInterval(() => setRoleIdx((i) => (i + 1) % roles.length), 2600);
    return () => clearInterval(id);
  }, []);

  // open each mission's laptop as soon as it scrolls into view
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('opened', 'seen')),
      { threshold: 0.2 }
    );
    document.querySelectorAll('.mission').forEach((m) => io.observe(m));
    return () => io.disconnect();
  }, []);

  const onHeroMove = (e) => {
    const el = visualRef.current;
    if (!el) return;
    el.style.setProperty('--mx', ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3));
    el.style.setProperty('--my', ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3));
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(personal.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <main className="story">
      <Guide />

      {/* ── 00 · BOOT ─────────────────────────────────────── */}
      <section
        className="hero"
        onPointerMove={onHeroMove}
        data-fx
        data-chapter
        data-wp="tr"
        data-target=".hero-visual"
        data-label="Hello"
        data-say="Hi! I'm Gowtham's agent. Scroll and I'll fly along — or click me and I'll give you the full tour myself."
      >
        <div className="hero-aurora" aria-hidden="true" data-speed="0.25" />
        <div className="container hero-grid">
          <div className="hero-copy hero-in">
            <div>
              <span className="status-pill">
                <span className="status-dot" /> Open to AI / ML engineering roles
              </span>
            </div>
            <h1 className="h-display">
              I engineer <span className="serif grad-text">intelligent</span>
              <br />
              systems that ship.
            </h1>
            <p className="lead">
              Hi, I&apos;m <strong style={{ color: 'var(--text)' }}>Gowtham</strong> — an AI Engineer building{' '}
              <span className="role-rotator" aria-live="polite">
                {roles.map((r, i) => (
                  <span key={r} className={i === roleIdx ? 'on' : i === (roleIdx - 1 + roles.length) % roles.length ? 'off' : ''} style={{ color: 'var(--accent)', fontWeight: 500 }}>
                    {r}
                  </span>
                ))}
              </span>
              <br />
              from first prototype to production.
            </p>
            <div className="hero-actions">
              <a href="#missions" className="btn btn-primary">
                Start the tour <Icon name="arrowDown" size={16} />
              </a>
              <Link href="/contact" className="btn btn-outline">
                Let&apos;s talk
              </Link>
            </div>
            <div className="hero-meta">
              <div className="metric">
                <strong><Counter to={internships.length} /></strong>
                <span>AI internships</span>
              </div>
              <div className="metric">
                <strong><Counter to={podiums} /></strong>
                <span>Hackathon podiums</span>
              </div>
              <div className="metric">
                <strong><Counter to={projects.length} /></strong>
                <span>Projects built</span>
              </div>
              <div className="metric">
                <strong><Counter to={personal.stats.github_repos} suffix="+" /></strong>
                <span>GitHub repos</span>
              </div>
            </div>
          </div>

          <div className="hero-visual" ref={visualRef}>
            {/* depth layers: each drifts at its own speed while scrolling */}
            <div className="layer-far" data-speed="-0.18" aria-hidden="true">
              <svg className="blueprint" viewBox="0 0 600 600">
                <circle cx="300" cy="300" r="286" />
                <circle cx="300" cy="300" r="210" strokeDasharray="2 8" />
                <path d="M300 0 V60 M300 540 V600 M0 300 H60 M540 300 H600" />
                <path d="M92 92 l26 26 M508 92 l-26 26 M92 508 l26 -26 M508 508 l-26 -26" />
              </svg>
            </div>
            <div className="hero-orbit" aria-hidden="true" />
            <div className="hero-orbit o2" aria-hidden="true" />
            <div className="layer-mid" data-speed="-0.08">
              <NeuralSphere />
            </div>
            <span className="reg r1" aria-hidden="true" />
            <span className="reg r2" aria-hidden="true" />

            <div className="layer-near" data-speed="0.12">
              <div className="float-card" style={{ top: '7%', left: '-3%', '--d': 14 }}>
                <div className="fc-label">FHIRFlow</div>
                <div className="fc-strong">5 agents orchestrated</div>
                <div className="agent-steps">
                  {[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ '--i': i }} />)}
                </div>
              </div>
              <div className="float-card" style={{ top: '16%', right: '-4%', '--d': -18, animationDelay: '-2s' }}>
                <div className="fc-row">
                  <span className="fc-icon"><Icon name="paper" size={17} /></span>
                  <div>
                    <div className="fc-label" style={{ marginBottom: 2 }}>ICAITICA 2026</div>
                    <div className="fc-strong">Best Paper Award</div>
                  </div>
                </div>
              </div>
              <div className="float-card" style={{ bottom: '10%', right: '2%', '--d': 22, animationDelay: '-1s' }}>
                <div className="fc-label">LLM latency · Noukha</div>
                <div className="fc-big" style={{ color: 'var(--green)' }}>−32%</div>
              </div>
              <div className="spec-plate" style={{ bottom: '6%', left: '-4%', '--d': -12 }}>
                <div><span>MODEL</span>GD-01</div>
                <div><span>CLASS</span>AI ENGINEER</div>
                <div><span>STATUS</span><b>● ONLINE</b></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 01 · ORIGIN ───────────────────────────────────── */}
      <section
        className="chapter"
        data-chapter
        data-wp="r"
        data-target=".beats"
        data-label="Origin"
        data-say="He learned by teaching others. Then he started building agents — like me."
      >
        <span className="ghost-num" data-speed="-0.14" aria-hidden="true">01</span>
        <div className="container">
          <div className="ch-head" data-reveal>
            <span className="ch-num">01</span>
            <h2 className="h-section">
              How it <span className="serif">started</span>
            </h2>
          </div>
          <div className="beats">
            <div className="beat" data-reveal>
              <span className="beat-ico"><Icon name="school" size={20} /></span>
              <h3>Learn</h3>
              <p>{education.map((ed) => `${ed.degree} — ${ed.institution}`).join('. ')}.</p>
              <span className="beat-when">2022 →</span>
            </div>
            <div className="beat" data-reveal style={{ '--delay': '0.08s' }}>
              <span className="beat-ico"><Icon name="users" size={20} /></span>
              <h3>Teach</h3>
              <p>
                {[...gdg].reverse().map((g) => g.role).join(', then ')} at GDGoC SKASC — a 200+ member community. Founded {spork?.org}, mentoring {personal.stats.students_mentored}+ students through real projects.
              </p>
              <span className="beat-when">2023 →</span>
            </div>
            <div className="beat" data-reveal style={{ '--delay': '0.16s' }}>
              <span className="beat-ico"><Icon name="agents" size={20} /></span>
              <h3>Build agents</h3>
              <p>Multi-agent systems in production across {internships.length} AI internships — and the missions below.</p>
              <span className="beat-when">2025 → now</span>
            </div>
          </div>
        </div>
      </section>

      <Circuit />

      {/* ── 02 · MISSIONS ─────────────────────────────────── */}
      <div id="missions" className="missions-intro container" data-reveal>
        <span className="ch-num">02</span>
        <h2 className="h-section">
          {numberWords[missions.length] || missions.length} <span className="serif">missions</span>
        </h2>
        <p className="lead">The agent opens each one: the problem, how the system solves it, and what came out of it.</p>
      </div>

      {missions.map((p, i) => {
        const pins = awardsFor(p.id);
        const s = steps(p);
        const flip = i % 2 === 1;
        return (
          <section
            key={p.id}
            className={`chapter mission ${flip ? 'flip' : ''}`}
            data-chapter
            data-wp={flip ? 'r' : 'l'}
            data-target=".stage"
            data-label={`Mission ${String(i + 1).padStart(2, '0')}`}
            data-say={`Mission ${String(i + 1).padStart(2, '0')} — ${lines[p.id] || p.subtitle}`}
          >
            <span className={`ghost-num ${flip ? 'left' : ''}`} data-speed="-0.12" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="container mission-grid">
              <div className="mission-media">
                <div className="stage" data-fx>
                  <div className="stage-3d">
                    <div className="lid">
                      <div className="case-frame" onClick={() => setSelectedProject(p)}>
                        <div className="frame-bar">
                          <i /><i /><i />
                          <span>github.com/gowtham-dd/{p.github.split('/').pop()}</span>
                        </div>
                        <div className="frame-screen">
                          <div className="screen-img">
                            <ProjectMedia project={p} />
                          </div>
                          <span className="scan-beam" aria-hidden="true" />
                          <Hud />
                        </div>
                      </div>
                    </div>
                    <div className="deck" aria-hidden="true">
                      <span>GD-AGENT · MISSION_{String(i + 1).padStart(2, '0')}</span>
                      <span className="deck-led" />
                    </div>

                    {/* exploded layers that separate from the screen as you scroll */}
                    <div className="xl xl-a">
                      <span className="xl-k">PIPELINE</span>
                      <b>{s.length} stages</b>
                    </div>
                    <div className="xl xl-b">
                      {(p.tech_stack || p.tags).slice(0, 3).map((t) => (
                        <span key={t} className="tag">{t}</span>
                      ))}
                    </div>
                    {pins[0] ? (
                      <div className="xl xl-c gold">
                        <Icon name={/best paper/i.test(pins[0].result) ? 'paper' : 'trophy'} size={16} />
                        <b>{pins[0].result}</b>
                      </div>
                    ) : (
                      <div className="xl xl-c">
                        <Icon name={categoryIcon[p.category] || 'agents'} size={16} />
                        <b>{p.category}</b>
                      </div>
                    )}
                  </div>
                </div>
                <ol className="pipeline-live" aria-label={`${p.title} pipeline`}>
                  {s.map((step, k) => (
                    <li key={k} style={{ '--k': k }}>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mission-copy" data-reveal style={{ '--delay': '0.08s' }}>
                <div className="case-index">
                  SYS://MISSION_{String(i + 1).padStart(2, '0')} · {p.category}
                </div>
                <h3>{p.title}</h3>
                <div className="case-sub">{p.subtitle}</div>
                <dl className="pas">
                  <div>
                    <dt>Problem</dt>
                    <dd>{p.problem}</dd>
                  </div>
                  <div>
                    <dt>Approach</dt>
                    <dd>{p.approach}</dd>
                  </div>
                  <div>
                    <dt>Result</dt>
                    <dd className="pas-result">{p.result}</dd>
                  </div>
                </dl>
                {pins.length > 0 && (
                  <div className="pins">
                    {pins.map((h) => (
                      <button key={h.id} className="pin" onClick={() => cert(h) && setSelectedCert({ image: cert(h), title: h.title })}>
                        {thumb(h) ? <img src={thumb(h)} alt="" className="pin-thumb" loading="lazy" /> : <Icon name="trophy" size={15} />}
                        <span>
                          <b>{h.result}</b> · {h.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="case-actions">
                  <button className="btn btn-primary" onClick={() => setSelectedProject(p)}>
                    {p.playground ? 'Open the live lab' : 'Full details'} <Icon name="arrowRight" size={16} className="arrow" />
                  </button>
                  {p.demo && (
                    <a className="btn btn-outline" href={p.demo} target="_blank" rel="noopener noreferrer">
                      {p.id === 'pr-reviewer' ? 'Install app' : 'Live demo'} <Icon name="arrowUpRight" size={15} />
                    </a>
                  )}
                  <a className="btn btn-outline" href={p.github} target="_blank" rel="noopener noreferrer">
                    <GitHubMark /> Code
                  </a>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      <div className="container more-lab" data-reveal>
        <span className="muted">Also in the lab:</span>
        {more.slice(0, 5).map((p) => (
          <button key={p.id} className="tag lab-chip" onClick={() => setSelectedProject(p)}>
            {p.title}
          </button>
        ))}
        <Link href="/projects" className="link-arrow">
          All {projects.length} projects <Icon name="arrowRight" size={14} />
        </Link>
      </div>

      <Circuit flip />

      {/* ── 03 · FIELD WORK ───────────────────────────────── */}
      <section
        className="chapter"
        data-chapter
        data-wp="r"
        data-target=".xp-timeline"
        data-label="Field work"
        data-say={`${internships.length} AI internships. Here's where his systems run in production.`}
      >
        <span className="ghost-num" data-speed="-0.14" aria-hidden="true">03</span>
        <div className="container">
          <div className="ch-head" data-reveal>
            <span className="ch-num">03</span>
            <h2 className="h-section">
              Field <span className="serif">work</span>
            </h2>
          </div>
          <ol className="xp-timeline">
            {internships.map((e, i) => (
              <li key={e.id} data-reveal style={{ '--delay': `${i * 0.06}s` }}>
                <div className="logo-box">{e.logo && <img src={e.logo} alt={e.org} loading="lazy" />}</div>
                <div className="xp-main">
                  <div className="xp-top">
                    <span className="xp-role">{e.org}</span>
                    <span className="xp-period">{e.period}</span>
                  </div>
                  <div className="xp-org">{e.role}</div>
                  <p>{highlight[e.id] || e.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── 04 · AWARDS — certificate wall ────────────────── */}
      <section
        className="chapter awards"
        data-chapter
        data-wp="l"
        data-target=".wall"
        data-label="Recognition"
        data-say={`The judges agreed — ${podiums} hackathon podiums, plus a Best Paper award. Tap any card for the certificate.`}
      >
        <span className="ghost-num left" data-speed="-0.14" aria-hidden="true">04</span>
        <div className="container">
          <div className="ch-head" data-reveal>
            <span className="ch-num">04</span>
            <h2 className="h-section">
              Awards &amp; <span className="serif">recognition</span>
            </h2>
          </div>
          <div className="wall">
            {cols.map((col, c) => (
              <div key={c} className="wall-col">
                {col.map((h) => {
                  const proof = cert(h);
                  return (
                    <Tilt
                      key={h.id}
                      as="article"
                      max={6}
                      className={`card cert-card ${proof ? 'has-proof' : ''}`}
                      onClick={() => proof && setSelectedCert({ image: proof, title: h.title })}
                      role={proof ? 'button' : undefined}
                      tabIndex={proof ? 0 : undefined}
                      onKeyDown={(e) => proof && e.key === 'Enter' && setSelectedCert({ image: proof, title: h.title })}
                    >
                      <div className="cert-thumb">
                        {thumb(h) && <img src={thumb(h)} alt={h.title} loading="lazy" />}
                        <span className={`cert-result ${/1st|best|gold/i.test(h.result) ? 'gold' : /2nd/i.test(h.result) ? 'silver' : /3rd/i.test(h.result) ? 'bronze' : ''}`}>
                          <Icon name={/top|finalist/i.test(h.result) ? 'star' : 'trophy'} size={13} /> {h.result}
                        </span>
                        {proof && (
                          <span className="cert-view">
                            <Icon name="search" size={14} /> Certificate
                          </span>
                        )}
                      </div>
                      <div className="cert-body">
                        <h4>{h.title}</h4>
                        <p>{h.project}</p>
                      </div>
                    </Tilt>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      <Circuit />

      {/* ── 05 · TOOLKIT ──────────────────────────────────── */}
      <section
        className="chapter"
        data-chapter
        data-wp="r"
        data-target=".toolkit"
        data-label="Toolkit"
        data-say="These are the tools I've watched him reach for most."
      >
        <span className="ghost-num" data-speed="-0.14" aria-hidden="true">05</span>
        <div className="container">
          <div className="ch-head" data-reveal>
            <span className="ch-num">05</span>
            <h2 className="h-section">
              The <span className="serif">toolkit</span>
            </h2>
          </div>
          <div data-reveal>
            <Toolkit />
          </div>
        </div>
      </section>

      {/* ── 06 · NEXT MISSION ─────────────────────────────── */}
      <section
        className="chapter chapter-last"
        data-chapter
        data-wp="l"
        data-target=".cta"
        data-label="Next mission"
        data-say="That's the tour. Got a mission for him? I'll make sure it reaches him."
      >
        <div className="container">
          <div className="cta" data-reveal>
            <Hud />
            <div className="eyebrow" style={{ color: '#9aa0b4', justifyContent: 'center' }}>
              Next mission
            </div>
            <h2 className="h-section">
              Have a hard AI problem?
              <br />
              <span className="serif">Let&apos;s build it.</span>
            </h2>
            <p>Open to full-time roles in Agentic AI, ML engineering and MLOps — and to ambitious collaborations.</p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/contact" className="btn btn-primary">
                Send a message <Icon name="arrowRight" size={16} className="arrow" />
              </Link>
              <button className="btn btn-outline" onClick={copyEmail}>
                <Icon name={copied ? 'check' : 'copy'} size={15} /> {copied ? 'Email copied' : 'Copy email'}
              </button>
              <a href={personal.resume} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                Résumé <Icon name="arrowUpRight" size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {selectedProject && <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />}
      {selectedCert && <CertificateModal certificate={selectedCert} onClose={() => setSelectedCert(null)} />}
    </main>
  );
}
