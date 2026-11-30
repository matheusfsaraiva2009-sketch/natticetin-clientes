/**
 * financeSync.ts
 *
 * Registra automaticamente uma venda no app de Finanças (nc2_sales no
 * localStorage + Firebase Realtime DB) quando um pedido é confirmado.
 *
 * Como funciona:
 * - O app de finanças (iframe em /financas/index.html) usa o mesmo origem,
 *   portanto compartilha o localStorage com o painel React.
 * - Escrevemos direto em nc2_sales (formato esperado pelo app de finanças).
 * - Em seguida acionamos a sincronização com o Firebase Realtime DB via REST,
 *   usando o mesmo projeto Firebase (melhor esforço — não bloqueia UI).
 */

import type { Order } from '../types'

// ── Tipos internos do app de finanças (formato de saveSale) ──────
interface FinanceSale {
  id:      string   // uid
  date:    string   // 'YYYY-MM-DD'
  prod:    string   // nome do produto (campo usado pelo app)
  size:    string   // tamanho ou ''
  qty:     number   // quantidade total
  price:   number   // preço unitário médio
  total:   number   // total da venda
  cost?:   number   // custo de fabricação total (opcional)
  status:  'pago'
  notes:   string   // 'Pedido #XXXXXX via site'
  ts:      number   // Date.now()
  orderId: string   // referência ao pedido original
}

const LS_KEY  = 'nc2_sales'
const DB_NS   = 'nat_cetim_v2'
const RTDB_URL = 'https://natticetin-default-rtdb.firebaseio.com'

// ── Helpers ───────────────────────────────────────────────────────

function readSales(): FinanceSale[] {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) ?? '[]') as FinanceSale[]
  } catch {
    return []
  }
}

function writeSales(sales: FinanceSale[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(sales))
}

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

function toYMD(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** Monta o nome/tamanho/preço médio do pedido para o campo "prod" das finanças */
function summarizeItems(order: Order): { prod: string; size: string; avgPrice: number } {
  if (order.items.length === 1) {
    const i = order.items[0]
    return { prod: i.name, size: i.size ?? '', avgPrice: i.price / 100 }
  }
  const names = [...new Set(order.items.map((i) => i.name))]
  const totalQty = order.items.reduce((s, i) => s + i.quantity, 0)
  const avgPrice = totalQty > 0 ? order.totalPrice / totalQty / 100 : 0
  return {
    prod:     names.length <= 2 ? names.join(' + ') : `${names[0]} (+${names.length - 1})`,
    size:     '',
    avgPrice: Number(avgPrice.toFixed(2)),
  }
}

/** Sincroniza com Firebase Realtime DB via REST (best-effort) */
async function pushToRtdb(sale: FinanceSale): Promise<void> {
  try {
    const url = `${RTDB_URL}/${DB_NS}/sales/${sale.id}.json`
    await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sale),
    })
  } catch (err) {
    console.warn('[financeSync] Falha ao sincronizar com RTDB:', err)
  }
}

// ── API pública ───────────────────────────────────────────────────

/**
 * Registra um pedido confirmado como venda nas finanças.
 * Chame após `confirmOrder()` retornar com sucesso.
 * @param order   - O pedido confirmado
 * @param cost    - Custo de fabricação total em reais (opcional, informado pelo admin)
 */
export async function registerOrderAsFinanceSale(order: Order, cost?: number): Promise<void> {
  // Evita duplicatas
  const existing = readSales()
  if (existing.some((s) => s.orderId === order.id)) return

  const { prod, size, avgPrice } = summarizeItems(order)
  const totalQty = order.items.reduce((s, i) => s + i.quantity, 0)
  const shortId  = order.id.slice(-6).toUpperCase()

  const sale: FinanceSale = {
    id:      uid(),
    date:    toYMD(order.confirmedAt ?? order.createdAt ?? new Date()),
    prod,
    size,
    qty:     totalQty,
    price:   avgPrice,
    total:   order.totalPrice / 100,
    ...(cost !== undefined && cost > 0 ? { cost } : {}),
    status:  'pago',
    notes:   `Pedido #${shortId} via site`,
    ts:      Date.now(),
    orderId: order.id,
  }

  // 1. Salva no localStorage (compartilhado com o iframe)
  writeSales([...existing, sale])

  // 2. Sincroniza com Firebase Realtime DB (best-effort, não bloqueia)
  await pushToRtdb(sale)
}

/**
 * Remove a venda nas finanças caso o pedido seja revertido.
 */
export function removeFinanceSaleByOrderId(orderId: string): void {
  writeSales(readSales().filter((s) => s.orderId !== orderId))
}
