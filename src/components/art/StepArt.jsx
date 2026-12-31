// Ilustraciones animadas de la guía de primer ingreso. Todo SVG, sin imágenes.
export default function StepArt({ step }) {
  const common = { viewBox: '0 0 280 170', fill: 'none', 'aria-hidden': true, className: `step-art sa-${step}` }
  if (step === 0)
    return (
      <svg {...common}>
        <rect x="26" y="34" width="70" height="96" rx="12" className="sa-card" />
        <rect x="105" y="26" width="70" height="104" rx="12" className="sa-card sa-pick" />
        <rect x="184" y="34" width="70" height="96" rx="12" className="sa-card" />
        {[26, 105, 184].map((x, i) => (
          <g key={x}>
            <rect x={x + 8} y={(i === 1 ? 34 : 42)} width="54" height="38" rx="7" className="sa-fill" />
            <rect x={x + 8} y={(i === 1 ? 90 : 98)} width="34" height="5" rx="2.5" className="sa-line" />
            <rect x={x + 8} y={(i === 1 ? 102 : 110)} width="22" height="7" rx="3.5" className="sa-sig" />
          </g>
        ))}
        <g className="sa-cursor">
          <path d="M150 96l0 26 7-6 5 12 6-3-5-12 9-1z" fill="var(--ink)" stroke="var(--bg)" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      </svg>
    )
  if (step === 1)
    return (
      <svg {...common}>
        <rect x="40" y="26" width="200" height="118" rx="16" className="sa-card" />
        <rect x="56" y="42" width="110" height="26" rx="13" className="sa-fill sa-b1" />
        <rect x="114" y="76" width="110" height="26" rx="13" className="sa-sig-fill sa-b2" />
        <rect x="56" y="110" width="70" height="22" rx="11" className="sa-fill sa-b3" />
        <g className="sa-b3">
          <circle cx="76" cy="121" r="2.5" className="sa-dot d1" />
          <circle cx="88" cy="121" r="2.5" className="sa-dot d2" />
          <circle cx="100" cy="121" r="2.5" className="sa-dot d3" />
        </g>
        <path d="M196 89l5 5 9-10" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="sa-tick" />
      </svg>
    )
  if (step === 2)
    return (
      <svg {...common}>
        <rect x="30" y="52" width="220" height="14" rx="7" className="sa-fill" />
        <rect x="30" y="52" width="220" height="14" rx="7" className="sa-sig-fill sa-grow" />
        <g>
          <circle cx="30" cy="100" r="7" className="sa-sig-fill" />
          <rect x="46" y="94" width="70" height="5" rx="2.5" className="sa-line" />
          <rect x="46" y="104" width="44" height="5" rx="2.5" className="sa-fill" />
          <text x="250" y="104" textAnchor="end" className="sa-text">30%</text>
          <circle cx="30" cy="132" r="7" className="sa-ring" />
          <rect x="46" y="126" width="84" height="5" rx="2.5" className="sa-line" />
          <rect x="46" y="136" width="50" height="5" rx="2.5" className="sa-fill" />
          <text x="250" y="136" textAnchor="end" className="sa-text">70%</text>
        </g>
        <path d="M30 34h60" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
      </svg>
    )
  if (step === 3)
    return (
      <svg {...common}>
        {[0, 1].map((r) => {
          const y = r ? 124 : 52
          return (
            <g key={r}>
              <rect x="22" y={y - 34} width="236" height="68" rx="14" className="sa-card" />
              <rect x="38" y={y - 22} width={r ? 74 : 96} height="6" rx="3" className="sa-line" />
              <path d={`M42 ${y + 12}H238`} stroke="var(--line-2)" strokeWidth="2" strokeDasharray="3 5" />
              <path d={`M42 ${y + 12}H${r ? 150 : 196}`} stroke="var(--ink)" strokeWidth="2" className="sa-trace" />
              {[0, 1, 2, 3, 4].map((i) => (
                <circle key={i} cx={42 + i * 49} cy={y + 12} r="6" className={i === (r ? 2 : 3) ? 'sa-sig-fill' : i < (r ? 2 : 3) ? 'sa-card' : 'sa-fill'} stroke="var(--ink)" strokeWidth="1.4" />
              ))}
            </g>
          )
        })}
        <g className="sa-truck" transform="translate(214 -4)">
          <path d="M6 14l22 8-22 8 5-8z" fill="var(--ink)" />
        </g>
      </svg>
    )
  if (step === 5)
    return (
      <svg {...common}>
        <rect x="96" y="14" width="88" height="146" rx="16" className="sa-card" />
        <rect x="104" y="26" width="72" height="104" rx="8" className="sa-fill" />
        <rect x="120" y="42" width="40" height="40" rx="11" fill="var(--ink)" />
        <path d="M132 70V54l8 8 8-8v16" stroke="var(--bg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="112" y="92" width="56" height="6" rx="3" className="sa-line" />
        <rect x="120" y="104" width="40" height="6" rx="3" className="sa-line" />
        <g transform="translate(176 22)" className="sa-shield">
          <circle cx="16" cy="16" r="17" className="sa-sig-fill" />
          <path d="M16 8a6 6 0 0 0-6 6c0 6-3 8-3 8h18s-3-2-3-8a6 6 0 0 0-6-6zM13.5 25a2.5 2.5 0 0 0 5 0" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      </svg>
    )
  return (
    <svg {...common}>
      <rect x="50" y="40" width="180" height="90" rx="16" className="sa-card" />
      {['4', '8', '2', '1'].map((d, i) => (
        <g key={i} className="sa-digit" style={{ animationDelay: `${i * 0.18}s` }}>
          <rect x={66 + i * 40} y="62" width="32" height="46" rx="9" className="sa-fill" />
          <text x={82 + i * 40} y="94" textAnchor="middle" className="sa-text big">{d}</text>
        </g>
      ))}
      <g transform="translate(206 24)" className="sa-shield">
        <path d="M0 6l14-6 14 6v13c0 10-6 17-14 20C6 36 0 29 0 19z" className="sa-sig-fill" />
        <path d="M8 19l5 5 8-9" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
