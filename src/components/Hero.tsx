import React from 'react';
import { BRAND, HERO_IMAGE } from '../lib/brand';

interface HeroProps {
  onLaunch: () => void;
}

const FEATURES = ['Code → Flowchart', 'Flowchart → Code', 'Drag-drop blocks', 'Auto-layout', 'PNG export', 'Shareable links'];

const Hero: React.FC<HeroProps> = ({ onLaunch }) => (
  <section className="hero" style={{ backgroundImage: `url(${HERO_IMAGE})` }}>
    <div className="hero-scrim" />
    <div className="hero-grid-overlay" aria-hidden="true" />

    <div className="hero-inner">
      <div className="hero-eyebrow">
        <span className="hero-dot" />
        Bi-directional code visualisation
      </div>

      <h1 className="hero-title">
        Code and flowchart,
        <span className="hero-title-accent"> always in sync.</span>
      </h1>

      <p className="hero-sub">{BRAND.description}</p>

      <div className="hero-actions">
        <button className="btn btn-primary btn-lg" onClick={onLaunch}>
          Open Studio
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>
        <a className="btn btn-ghost btn-lg" href={BRAND.repo} target="_blank" rel="noreferrer">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.2.8-.5v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.7.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17 4.7 18 5 18 5c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.5-2.7 5.5-5.3 5.8.4.4.8 1.1.8 2.2v3.3c0 .3.2.6.8.5 4.6-1.5 7.9-5.8 7.9-10.9C23.5 5.7 18.3.5 12 .5z" />
          </svg>
          View source
        </a>
      </div>

      <ul className="hero-features">
        {FEATURES.map((f) => (
          <li key={f} className="hero-feature-pill">{f}</li>
        ))}
      </ul>
    </div>

    <button className="hero-scroll" onClick={onLaunch} aria-label="Scroll to studio">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </button>
  </section>
);

export default Hero;
