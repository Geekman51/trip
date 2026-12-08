const { normalize } = require('./doc')

const DOC_PREFIX = 'trip:mp:doc:'
const RECENT_KEY = 'trip:mp:recent'
const ACTIVE_KEY = 'trip:mp:active'

function read(key) {
  try {
    const value = wx.getStorageSync(key)
    if (value === '' || value === undefined || value === null) return null
    return value
  } catch (err) {
    return null
  }
}

function write(key, value) {
  wx.setStorageSync(key, value)
}

function docKey(code) {
  return DOC_PREFIX + code
}

function loadTrip(code) {
  if (!code) return null
  const raw = read(docKey(code))
  if (!raw || typeof raw !== 'object') return null
  return normalize(raw)
}

function saveTrip(trip) {
  const clean = normalize(trip)
  if (!clean) return trip
  clean.updatedAt = Date.now()
  write(docKey(clean.code), clean)
  return clean
}

function getActiveCode() {
  const code = read(ACTIVE_KEY)
  return typeof code === 'string' ? code : ''
}

function setActive(code) {
  write(ACTIVE_KEY, code || '')
}

function getActiveTrip() {
  return loadTrip(getActiveCode())
}

function listRecent() {
  const list = read(RECENT_KEY)
  return Array.isArray(list) ? list : []
}

function touchRecent(trip) {
  if (!trip || !trip.code) return
  const list = listRecent().filter((row) => row && row.code !== trip.code)
  list.unshift({
    code: trip.code,
    title: (trip.meta && trip.meta.title) || '未命名行程',
    updatedAt: Date.now()
  })
  write(RECENT_KEY, list.slice(0, 20))
}

function removeRecent(code) {
  const list = listRecent().filter((row) => row && row.code !== code)
  write(RECENT_KEY, list)
}

module.exports = {
  DOC_PREFIX,
  loadTrip,
  saveTrip,
  getActiveCode,
  setActive,
  getActiveTrip,
  listRecent,
  touchRecent,
  removeRecent
}
