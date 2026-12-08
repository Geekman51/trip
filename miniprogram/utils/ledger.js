/** 账本：金额按分算，避免 0.1 + 0.2。余数分给排在前面的参与人。 */

function toCents(raw) {
  const s = String(raw == null ? '' : raw).replace(/[^\d.]/g, '')
  if (!s || s === '.') return 0
  const parts = s.split('.')
  const whole = parseInt(parts[0] || '0', 10) || 0
  const digits = parts[1] || ''
  const d0 = parseInt(digits[0] || '0', 10) || 0
  const d1 = parseInt(digits[1] || '0', 10) || 0
  const d2 = parseInt(digits[2] || '0', 10) || 0
  let cents = whole * 100 + d0 * 10 + d1
  if (d2 >= 5) cents += 1
  return cents
}

function formatYuan(cents) {
  const sign = cents < 0 ? '-' : ''
  const n = Math.abs(cents)
  const yuan = Math.floor(n / 100)
  const frac = n % 100
  if (frac === 0) return sign + String(yuan)
  if (frac % 10 === 0) return sign + yuan + '.' + String(frac / 10)
  const f = frac < 10 ? '0' + frac : String(frac)
  return sign + yuan + '.' + f
}

function participantsOf(cost, members) {
  const ids = members.map((m) => m.id)
  if (!cost.participantIds || !cost.participantIds.length) return ids
  const known = {}
  ids.forEach((id) => {
    known[id] = true
  })
  const picked = cost.participantIds.filter((id) => known[id])
  return picked.length ? picked : ids
}

function summarize(trip) {
  const members = trip.members || []
  const paid = {}
  const owe = {}
  members.forEach((m) => {
    paid[m.id] = 0
    owe[m.id] = 0
  })
  let total = 0
  let missingPayer = false
  ;(trip.costs || []).forEach((cost) => {
    const cents = toCents(cost.amt)
    if (!cents) return
    const parts = participantsOf(cost, members)
    if (!parts.length) return
    total += cents
    if (cost.payerId && paid[cost.payerId] != null) paid[cost.payerId] += cents
    else missingPayer = true
    const base = Math.floor(cents / parts.length)
    let rem = cents - base * parts.length
    parts.forEach((id) => {
      const extra = rem > 0 ? 1 : 0
      if (rem > 0) rem -= 1
      owe[id] = (owe[id] || 0) + base + extra
    })
  })

  const creditors = []
  const debtors = []
  members.forEach((m) => {
    const bal = (paid[m.id] || 0) - (owe[m.id] || 0)
    if (bal > 0) creditors.push([m.id, bal])
    else if (bal < 0) debtors.push([m.id, -bal])
  })
  creditors.sort((a, b) => b[1] - a[1])
  debtors.sort((a, b) => b[1] - a[1])
  const transfers = []
  let i = 0
  let j = 0
  while (i < debtors.length && j < creditors.length) {
    const share = Math.min(debtors[i][1], creditors[j][1])
    if (share > 0) transfers.push({ from: debtors[i][0], to: creditors[j][0], cents: share })
    debtors[i][1] -= share
    creditors[j][1] -= share
    if (debtors[i][1] === 0) i += 1
    if (creditors[j][1] === 0) j += 1
  }

  return { total, paid, owe, transfers, missingPayer }
}

module.exports = {
  toCents,
  formatYuan,
  participantsOf,
  summarize
}
