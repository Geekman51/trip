const NAMES = ['铁憨憨', '工具人', '拖油瓶', '老司机', '小仙女', '男闺蜜', '背锅侠']

const COLORS = ['#ff8fb8', '#6cb8ff', '#ffd23f', '#7ad9b0', '#b49cff', '#ffab6b']

function initial(name) {
  const s = String(name || '').trim()
  if (!s) return '?'
  return Array.from(s)[0]
}

function suggestName(usedNames) {
  const used = {}
  ;(usedNames || []).forEach((n) => {
    used[n] = true
  })
  const free = NAMES.filter((n) => !used[n])
  const pool = free.length ? free : NAMES
  return pool[Math.floor(Math.random() * pool.length)]
}

function decorateMembers(trip) {
  return (trip.members || []).map((m, i) => ({
    id: m.id,
    name: m.name,
    initial: initial(m.name),
    color: COLORS[i % COLORS.length],
    isMe: m.id === trip.meId
  }))
}

function memberById(trip, id) {
  const list = trip.members || []
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id) return list[i]
  }
  return null
}

module.exports = {
  NAMES,
  COLORS,
  initial,
  suggestName,
  decorateMembers,
  memberById
}
