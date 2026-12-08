const { uid } = require('./id')

function normalize(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.code !== 'string' || !raw.code) return null
  const trip = raw
  if (!trip.meta || typeof trip.meta !== 'object') trip.meta = {}
  if (typeof trip.meta.title !== 'string' || !trip.meta.title.trim()) trip.meta.title = '我们的旅行'
  if (typeof trip.meta.place !== 'string') trip.meta.place = ''
  if (typeof trip.meta.date !== 'string') trip.meta.date = ''
  if (typeof trip.meta.memo !== 'string') trip.meta.memo = ''
  ;['categories', 'items', 'books', 'plans', 'spots', 'tips', 'costs', 'members'].forEach((key) => {
    if (!Array.isArray(trip[key])) trip[key] = []
  })
  if (!trip.members.length) {
    const id = uid('m')
    trip.members.push({ id: id, name: '搭子' })
    trip.meId = id
  }
  trip.members.forEach((m) => {
    if (!m.id) m.id = uid('m')
    if (typeof m.name !== 'string' || !m.name.trim()) m.name = '搭子'
  })
  if (!trip.members.some((m) => m.id === trip.meId)) trip.meId = trip.members[0].id
  const alive = {}
  trip.members.forEach((m) => {
    alive[m.id] = true
  })
  trip.items.forEach((item) => {
    if (!item.cells || typeof item.cells !== 'object' || Array.isArray(item.cells)) item.cells = {}
    Object.keys(item.cells).forEach((id) => {
      if (!alive[id]) delete item.cells[id]
    })
  })
  trip.spots.forEach((spot) => {
    if (!Array.isArray(spot.votes)) spot.votes = []
    spot.votes = spot.votes.filter((id) => alive[id])
  })
  trip.costs.forEach((cost) => {
    if (cost.participantIds && !Array.isArray(cost.participantIds)) cost.participantIds = null
  })
  return trip
}

function removeById(list, id) {
  if (!Array.isArray(list)) return
  const i = list.findIndex((row) => row && row.id === id)
  if (i >= 0) list.splice(i, 1)
}

function byId(list, id) {
  if (!Array.isArray(list)) return null
  for (let i = 0; i < list.length; i++) {
    if (list[i] && list[i].id === id) return list[i]
  }
  return null
}

module.exports = { normalize, removeById, byId }
