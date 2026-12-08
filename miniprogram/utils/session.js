const store = require('./store')

function openTripOrHome() {
  const trip = store.getActiveTrip()
  if (!trip) {
    wx.reLaunch({ url: '/pages/index/index' })
    return null
  }
  const title = (trip.meta && trip.meta.title) || '旅行共享文档'
  wx.setNavigationBarTitle({ title: title })
  return trip
}

function commit(page, trip, extra) {
  store.saveTrip(trip)
  store.touchRecent(trip)
  const data = Object.assign({ trip: trip }, extra || {})
  page.setData(data)
  const title = (trip.meta && trip.meta.title) || '旅行共享文档'
  wx.setNavigationBarTitle({ title: title })
  return trip
}

module.exports = { openTripOrHome, commit }
