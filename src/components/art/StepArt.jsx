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
        <path d="M60 30v112" stroke="var(--line-2)" strokeWidth="2" strokeDasharray="3 5" />
        <path d="M60 30v112" stroke="var(--ink)" strokeWidth="2" className="sa-trace" />
        {[30, 86, 142].map((y, i) => (
          <g key={y}>
            <circle cx="60" cy={y} r="9" className={i === 2 ? 'sa-sig-fill' : 'sa-card'} />
            <rect x="82" y={y - 10} width={[96, 120, 84][i]} height="6" rx="3" className="sa-line" />
            <rect x="82" y={y + 2} width={[60, 72, 52][i]} height="5" rx="2.5" className="sa-fill" />
          </g>
        ))}
        <g className="sa-truck">
          <rect x="204" y="64" width="40" height="26" rx="5" className="sa-card" />
          <path d="M244 72h12l8 10v8h-20z" className="sa-card" />
          <circle cx="218" cy="94" r="5" fill="var(--ink)" />
          <circle cx="252" cy="94" r="5" fill="var(--ink)" />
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
