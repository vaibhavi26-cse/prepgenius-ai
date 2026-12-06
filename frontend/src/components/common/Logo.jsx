const Logo = ({ size = 'md' }) => {
  const isSmall = size === 'sm';
  const badge = isSmall ? 36 : 48;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <svg width={badge} height={badge} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="PrepGenius AI logo">
<defs><linearGradient id="pg-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1D6FE0"/><stop offset="1" stopColor="#38BDF8"/></linearGradient></defs>
        <rect x="2" y="2" width="96" height="96" rx="26" fill="url(#pg-g)"/>
        <rect x="2" y="2" width="96" height="96" rx="26" stroke="rgba(255,255,255,.35)" strokeWidth="1.5"/>
        <path d="M48.6 47 C40 44.5 28.5 49 30 60 C24.5 64.5 28 76 37.5 76.5 C41.5 82.5 48.6 81.5 48.6 81.5 Z" fill="#fff"/>
        <path d="M51.4 47 C60 44.5 71.5 49 70 60 C75.5 64.5 72 76 62.5 76.5 C58.5 82.5 51.4 81.5 51.4 81.5 Z" fill="#fff"/>
        <g stroke="#1D6FE0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M43 56 H36.5 V63"/><path d="M43 66.5 H39 L36 70"/><path d="M57 56 H63.5 V63"/><path d="M57 66.5 H61 L64 70"/><path d="M50 52 V76"/></g>
        <g fill="#1D6FE0"><circle cx="36.5" cy="64.5" r="2.4"/><circle cx="35" cy="71.5" r="2.4"/><circle cx="63.5" cy="64.5" r="2.4"/><circle cx="65" cy="71.5" r="2.4"/><circle cx="50" cy="52" r="2.4"/></g>
        <path d="M50 13 L83 27 L50 41 L17 27 Z" fill="#0B2A5B" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round"/>
        <path d="M33 34.5 V41.5 C33 46 67 46 67 41.5 V34.5" fill="#0B2A5B" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round"/>
        <path d="M83 27 V40" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round"/><circle cx="83" cy="42.5" r="3" fill="#FBBF24"/>
        
      </svg>

      <div>
        <div style={{
          fontSize: isSmall ? '1.05rem' : '1.35rem',
          fontWeight: 700,
          color: '#0B2A5B',
          lineHeight: 1.1,
          fontFamily: "'Poppins', sans-serif",
          letterSpacing: '-0.01em',
          display: 'flex'
        }}>
          <span style={{ color: '#0B2A5B' }}>Prep</span>
          <span style={{
            background: 'linear-gradient(135deg, #1D6FE0, #0EA5E9)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>Genius</span>
          <span style={{ color: '#0B2A5B', marginLeft: 4 }}>AI</span>
        </div>
        {!isSmall && (
          <div style={{
            fontSize: '0.6rem',
            fontWeight: 600,
            color: '#5B7497',
            letterSpacing: '2px',
            textTransform: 'uppercase',
            fontFamily: "'Poppins', sans-serif"
          }}>
            Learn · Practise · Get Placed
          </div>
        )}
      </div>
    </div>
  );
};

export default Logo;
