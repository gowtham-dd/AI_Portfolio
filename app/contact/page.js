'use client';
import { useState } from 'react';
import portfolioData from '@/data/portfolio.json';
import Icon, { GitHubMark } from '@/components/Icons';

const intents = ['Full-time role', 'Freelance project', 'Collaboration', 'Speaking / mentoring', 'Just saying hi'];

export default function ContactPage() {
  const { email, socials, location } = portfolioData.personal;
  const [name, setName] = useState('');
  const [from, setFrom] = useState('');
  const [intent, setIntent] = useState(intents[0]);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const sendEmail = (e) => {
    e.preventDefault();
    const subject = `${intent} — via portfolio`;
    const body = `Hi Gowtham,\n\n${message}\n\n— ${name || 'A visitor'}${from ? `\n${from}` : ''}`;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const channels = [
    { label: 'LinkedIn', value: 'Gowtham Duraipandi', href: socials.linkedin, ico: <Icon name="linkedin" size={20} /> },
    { label: 'GitHub', value: 'gowtham-dd', href: socials.github, ico: <GitHubMark size={19} /> },
    { label: 'Kaggle', value: 'gowthamdd', href: socials.kaggle, ico: <Icon name="chart" size={20} /> },
    { label: 'Medium', value: '@gowthamd997', href: socials.medium, ico: <Icon name="pen" size={19} /> },
  ];

  return (
    <main>
      <section className="page-head" style={{ paddingBottom: 'clamp(72px, 10vw, 128px)' }}>
        <div className="hero-aurora" aria-hidden="true" style={{ height: '100%' }} />
        <div className="container contact-grid">
          <div className="hero-in">
            <div className="eyebrow">Contact</div>
            <h1 className="h-display">
              Let&apos;s build <span className="serif grad-text">something great.</span>
            </h1>
            <p className="lead" style={{ marginBottom: 32 }}>
              Hiring for Agentic AI, ML engineering or MLOps — or have a project that needs an AI engineer? I usually reply within 24 hours.
            </p>

            <div className="card channel" style={{ marginBottom: 12 }}>
              <span className="ch-ico"><Icon name="mail" size={20} /></span>
              <span style={{ minWidth: 0 }}>
                <span className="ch-label" style={{ display: 'block' }}>Email</span>
                <a href={`mailto:${email}`} className="ch-value" style={{ wordBreak: 'break-all' }}>{email}</a>
              </span>
              <button className="icon-btn" style={{ marginLeft: 'auto' }} onClick={copy}>
                <Icon name={copied ? 'check' : 'copy'} size={14} /> {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              {channels.map((c) => (
                <a key={c.label} href={c.href} target="_blank" rel="noopener noreferrer" className="card card-hover channel">
                  <span className="ch-ico">{c.ico}</span>
                  <span>
                    <span className="ch-label" style={{ display: 'block' }}>{c.label}</span>
                    <span className="ch-value" style={{ fontSize: 14 }}>{c.value}</span>
                  </span>
                  <span className="ch-arrow"><Icon name="arrowUpRight" size={16} /></span>
                </a>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 24 }}>
              <span className="tag"><Icon name="pin" size={13} /> {location}</span>
              <span className="tag"><Icon name="clock" size={13} /> Replies &lt; 24h</span>
              <span className="tag"><Icon name="globe" size={13} /> Remote · Hybrid · On-site</span>
            </div>
          </div>

          <div className="card form-card" data-reveal style={{ boxShadow: 'var(--shadow-lg)' }}>
            <h2 className="h-card" style={{ fontSize: 26 }}>Send a message</h2>
            <p className="muted" style={{ fontSize: 14, margin: '6px 0 26px' }}>Opens your email app with everything filled in.</p>
            <form onSubmit={sendEmail}>
              <div className="field">
                <label>What&apos;s this about?</label>
                <div className="intent-chips">
                  {intents.map((i) => (
                    <button type="button" key={i} className={intent === i ? 'on' : ''} onClick={() => setIntent(i)}>{i}</button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0 14px' }}>
                <div className="field">
                  <label htmlFor="c-name">Your name</label>
                  <input id="c-name" type="text" placeholder="Jane Doe" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="c-from">Company / role (optional)</label>
                  <input id="c-from" type="text" placeholder="Acme AI · Hiring manager" value={from} onChange={(e) => setFrom(e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="c-msg">Message</label>
                <textarea id="c-msg" required placeholder="Hi Gowtham, we're building… and I'd love to talk about…" value={message} onChange={(e) => setMessage(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', height: 50 }}>
                Send message <Icon name="arrowRight" size={16} className="arrow" />
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
