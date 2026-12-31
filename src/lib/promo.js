// Campañas de oferta: precio tachado + precio de oferta mientras la campaña esté en curso.
export const promoOf = (p) => p?.promo || null

// Aplica a cada equipo disponible la mejor campaña vigente (la de menor precio).
export function applyCampaigns(products, campaigns, now = Date.now()) {
  const live = (campaigns || []).filter((c) => c.active && new Date(c.starts_at) <= now && new Date(c.ends_at) > now)
  if (!live.length) return products.map((p) => (p.promo ? { ...p, promo: null } : p))
  return products.map((p) => {
    if (p.status !== 'disponible') return p
    let best = null
    for (const c of live) {
      const item = (c.items || []).find((i) => i.product_id === p.id)
      let price = null
      if (item?.promo_price != null) price = Number(item.promo_price)
      else if (c.percent && (c.mode === 'todos' || item)) price = Math.round(Number(p.price) * (1 - Number(c.percent) / 100))
      if (price != null && price < Number(p.price) && (!best || price < best.price)) best = { price, c }
    }
    if (!best) return p
    const old = Number(p.price)
    return { ...p, price: best.price, promo: { old, pct: Math.round((1 - best.price / old) * 100), label: best.c.label || best.c.name, ends: best.c.ends_at } }
  })
}
