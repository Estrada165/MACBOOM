// Avioncito de papel que viaja desde el botón hasta el carrito.
const PLANE =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 3 10.2 14.3"/><path d="M21.5 3 14.8 21l-4.6-6.7L3.5 9.7 21.5 3z"/></svg>'

export function bumpCart() {
  const el = document.querySelector('.cart-btn')
  if (!el) return
  el.classList.remove('bump')
  void el.offsetWidth
  el.classList.add('bump')
}

export function flyToCart(from) {
  const target = document.querySelector('.cart-btn')
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!from || !target || reduce || !from.animate) return bumpCart()
  const a = from.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  const x0 = a.left + a.width / 2 - 16
  const y0 = a.top + a.height / 2 - 16
  const dx = b.left + b.width / 2 - 16 - x0
  const dy = b.top + b.height / 2 - 16 - y0
  const lift = Math.max(70, Math.min(160, Math.abs(dy) * 0.5 + 60))
  const el = document.createElement('div')
  el.className = 'fly'
  el.innerHTML = PLANE
  el.style.cssText = `left:${x0}px;top:${y0}px`
  document.body.appendChild(el)
  const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({
    t,
    x: dx * t,
    y: dy * t - Math.sin(Math.PI * t) * lift,
  }))
  const frames = pts.map((p, i) => {
    const n = pts[Math.min(i + 1, pts.length - 1)]
    const m = pts[Math.max(i - 1, 0)]
    const ang = (Math.atan2(n.y - m.y, n.x - m.x) * 180) / Math.PI + 45
    const sc = 1 - p.t * 0.35
    return { offset: p.t, opacity: p.t > 0.94 ? 0 : 1, transform: `translate(${p.x}px, ${p.y}px) rotate(${ang}deg) scale(${sc})` }
  })
  frames[0].transform = `translate(0px, 0px) rotate(-10deg) scale(.6)`
  const anim = el.animate(frames, { duration: 820, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' })
  anim.onfinish = () => {
    el.remove()
    bumpCart()
  }
}
