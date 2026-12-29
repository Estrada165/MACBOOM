import { useEffect } from 'react'
import { useCart } from '../lib/cart'
import { demoCombos } from '../lib/demo'
import { money } from '../lib/format'

export default function CartDrawer() {
  const cart = useCart()

  useEffect(() => {
    if (!cart.open) return
    const onKey = (e) => e.key === 'Escape' && cart.setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [cart.open])

  if (!cart.open) return null

  return (
    <div className="drawer-wrap" onClick={() => cart.setOpen(false)}>
      <aside className="drawer glass" role="dialog" aria-modal="true" aria-label="Mi pedido" onClick={(e) => e.stopPropagation()}>
        <header>
          <div>
            <h3>Mi pedido</h3>
            <small>Lo envías por WhatsApp y te confirmamos stock y envío</small>
          </div>
          <button className="btn icon ghost" onClick={() => cart.setOpen(false)} aria-label="Cerrar">
            ✕
          </button>
        </header>

        <div className="drawer-body">
          {cart.items.length === 0 && <p className="muted">Aún no agregaste nada.</p>}
          {cart.items.map((i) => (
            <div className="line" key={i.id}>
              <div>
                <strong>{i.title}</strong>
                <small>{money(i.price)}</small>
              </div>
              <button className="btn icon ghost" onClick={() => cart.remove(i.id)} aria-label={`Quitar ${i.title}`}>
                🗑
              </button>
            </div>
          ))}

          <section className="combos">
            <h4>Completa tu MacBook con un combo</h4>
            {demoCombos.map((c) => {
              const added = cart.has(c.id)
              return (
                <div className="line combo" key={c.id}>
                  <div>
                    <strong>{c.name}</strong>
                    <small>{c.detail}</small>
                    <small>
                      <b>{money(c.price)}</b> <s>{money(c.was)}</s>
                    </small>
                  </div>
                  <button
                    className="btn"
                    disabled={added}
                    onClick={() => cart.add({ id: c.id, title: c.name, price: c.price })}
                  >
                    {added ? '✓' : 'Agregar'}
                  </button>
                </div>
              )
            })}
          </section>
        </div>

        <footer>
          <div className="total">
            <span>Total referencial</span>
            <strong>{money(cart.total)}</strong>
          </div>
          <a
            className={`btn wa ${cart.items.length ? '' : 'disabled'}`}
            href={cart.items.length ? cart.whatsappUrl() : undefined}
            target="_blank"
            rel="noreferrer"
          >
            Enviar pedido por WhatsApp
          </a>
          <small>Sin pago en línea: coordinas con un asesor.</small>
        </footer>
      </aside>
    </div>
  )
}
