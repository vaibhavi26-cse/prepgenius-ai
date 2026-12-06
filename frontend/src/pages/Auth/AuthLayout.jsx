import { useState, useEffect } from 'react';
import Logo from '../../components/common/Logo';
import './AuthLayout.css';

const taglines = [
  'AI mock interviews that actually prep you for the real thing.',
  'Track every subject, every streak, every step to placement.',
  'Resume feedback in seconds, not weeks.',
];

const PARTICLE_COUNT = 30;

const AuthLayout = ({ title, subtitle, children }) => {
  const [taglineIndex, setTaglineIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTaglineIndex((i) => (i + 1) % taglines.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    top: Math.random() * 100,
    size: 2 + Math.random() * 3,
    duration: 8 + Math.random() * 12,
    delay: Math.random() * 10,
  }));

  return (
    <div className="authLayout">
      <div className="authLayout__illustration">
        <div className="authLayout__particles">
          {particles.map((p) => (
            <span
              key={p.id}
              className="authLayout__particle"
              style={{
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: p.size,
                height: p.size,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`,
              }}
            />
          ))}
        </div>

        <div className="authLayout__blob authLayout__blob--purple" />
        <div className="authLayout__blob authLayout__blob--cyan" />

        <div className="authLayout__art">
          <div className="authLayout__orb">
            <span className="authLayout__orbIcon">🤖</span>
          </div>
          <div className="authLayout__floatCard authLayout__floatCard--1">📄 Resume Analysis</div>
          <div className="authLayout__floatCard authLayout__floatCard--2">🎯 Mock Interview</div>
          <div className="authLayout__floatCard authLayout__floatCard--3">📈 Study Plans</div>
        </div>

        <div className="authLayout__taglineWrap">
          <p key={taglineIndex} className="authLayout__tagline">
            {taglines[taglineIndex]}
          </p>
        </div>
      </div>

      <div className="authLayout__formSide">
        <div className="authLayout__card glassCard">
          <div className="authLayout__logo">
            <Logo size="md" />
          </div>
          {title && <h2 className="authLayout__title">{title}</h2>}
          {subtitle && <p className="authLayout__subtitle">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;