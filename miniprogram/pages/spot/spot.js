const session = require('../../utils/session')
const store = require('../../utils/store')
const { uid } = require('../../utils/id')
const { byId, removeById } = require('../../utils/doc')
const { memberById } = require('../../utils/names')

const KINDS = ['类型', '吃', '玩', '拍', '限定']

function hasPoint(spot) {
  return typeof spot.lat === 'number' && typeof spot.lng === 'number' &&
    spot.lat >= -90 && spot.lat <= 90 && spot.lng >= -180 && spot.lng <= 180
}

function mapOf(spots) {
  const marked = spots.filter(hasPoint)
  if (!marked.length) {
    return {
      mapLat: 35,
      mapLng: 104,
      mapScale: 3,
      markers: [],
      markerSpotIds: [],
      mapNote: '还没有标点。在地点上点「标在地图上」。'
    }
  }
  let lat = 0
  let lng = 0
  marked.forEach((s) => {
    lat += s.lat
    lng += s.lng
  })
  return {
    mapLat: lat / marked.length,
    mapLng: lng / marked.length,
    mapScale: marked.length === 1 ? 14 : 8,
    markers: marked.map((s, i) => ({
      id: i,
      latitude: s.lat,
      longitude: s.lng,
      title: s.name || '想去',
      iconPath: '/assets/pin.png',
      width: 28,
      height: 28,
      callout: {
        content: s.name || '想去',
        display: 'BYCLICK',
        padding: 8,
        borderRadius: 8,
        bgColor: '#fffdf8',
        color: '#2b2b2b',
        fontSize: 12
      }
    })),
    markerSpotIds: marked.map((s) => s.id),
    mapNote: '点一下标记，可以看地点名。'
  }
}

function present(trip) {
  const spots = trip.spots.slice().sort((a, b) => {
    const dv = (b.votes ? b.votes.length : 0) - (a.votes ? a.votes.length : 0)
    if (dv) return dv
    return (a.o || 0) - (b.o || 0)
  }).map((spot) => {
    const votes = spot.votes || []
    const kind = KINDS.indexOf(spot.kind)
    return {
      id: spot.id,
      name: spot.name || '',
      kind: spot.kind || '',
      kindIndex: kind >= 0 ? kind : 0,
      area: spot.area || '',
      note: spot.note || '',
      link: spot.link || '',
      voteCount: votes.length,
      voted: votes.indexOf(trip.meId) >= 0,
      voters: votes.map((id) => {
        const m = memberById(trip, id)
        return m ? { id: id, name: m.name } : null
      }).filter(Boolean),
      pinned: hasPoint(spot)
    }
  })
  const tips = trip.tips.map((tip) => {
    const who = memberById(trip, tip.by)
    return {
      id: tip.id,
      text: tip.text || '',
      who: who ? who.name : ''
    }
  })
  return Object.assign({ spots: spots, tips: tips, kindOptions: KINDS }, mapOf(trip.spots))
}

Page({
  data: {
    trip: null,
    spots: [],
    tips: [],
    kindOptions: KINDS,
    mapLat: 35,
    mapLng: 104,
    mapScale: 3,
    markers: [],
    markerSpotIds: [],
    mapNote: ''
  },
  onShow() {
    this.reload()
  },
  reload() {
    const trip = session.openTripOrHome()
    if (!trip) return
    this.setData(Object.assign({ trip: trip }, present(trip)))
  },
  onTripChange() {
    this.reload()
  },
  onAdd() {
    const trip = store.getActiveTrip()
    trip.spots.push({
      id: uid('s'),
      name: '',
      kind: '',
      area: '',
      note: '',
      link: '',
      lat: null,
      lng: null,
      votes: [],
      by: trip.meId,
      o: Date.now()
    })
    session.commit(this, trip, present(trip))
  },
  onText(e) {
    const trip = this.data.trip
    const spot = byId(trip.spots, e.currentTarget.dataset.id)
    const field = e.currentTarget.dataset.field
    if (!spot || !field) return
    spot[field] = e.detail.value
    session.commit(this, trip, present(trip))
  },
  onKind(e) {
    const trip = this.data.trip
    const spot = byId(trip.spots, e.currentTarget.dataset.id)
    if (!spot) return
    const label = KINDS[Number(e.detail.value)] || ''
    spot.kind = label === '类型' ? '' : label
    session.commit(this, trip, present(trip))
  },
  onVote(e) {
    const trip = this.data.trip
    const spot = byId(trip.spots, e.currentTarget.dataset.id)
    if (!spot) return
    if (!Array.isArray(spot.votes)) spot.votes = []
    const i = spot.votes.indexOf(trip.meId)
    if (i >= 0) spot.votes.splice(i, 1)
    else spot.votes.push(trip.meId)
    session.commit(this, trip, present(trip))
  },
  onPin(e) {
    const id = e.currentTarget.dataset.id
    const self = this
    wx.chooseLocation({
      success(res) {
        const trip = store.getActiveTrip()
        const spot = byId(trip.spots, id)
        if (!spot) return
        spot.lat = res.latitude
        spot.lng = res.longitude
        if (!spot.name && res.name) spot.name = res.name
        if (!spot.area && res.address) spot.area = res.address
        session.commit(self, trip, present(trip))
      },
      fail(err) {
        const msg = (err && err.errMsg) || ''
        if (msg.indexOf('cancel') >= 0) return
        wx.showToast({ title: '没标上', icon: 'none' })
      }
    })
  },
  onUnpin(e) {
    const trip = this.data.trip
    const spot = byId(trip.spots, e.currentTarget.dataset.id)
    if (!spot) return
    spot.lat = null
    spot.lng = null
    session.commit(this, trip, present(trip))
  },
  onSchedule(e) {
    const trip = this.data.trip
    const spot = byId(trip.spots, e.currentTarget.dataset.id)
    if (!spot) return
    const name = (spot.name || '').trim()
    if (!name) {
      wx.showToast({ title: '先写地点名', icon: 'none' })
      return
    }
    trip.plans.push({
      id: uid('p'),
      date: '',
      time: '',
      what: name,
      where: name,
      spotId: spot.id,
      o: Date.now()
    })
    session.commit(this, trip, present(trip))
    wx.showToast({ title: '已排进日程', icon: 'none' })
  },
  onCopyLink(e) {
    const link = e.currentTarget.dataset.link
    if (!link) return
    wx.setClipboardData({ data: link })
  },
  onDelete(e) {
    const id = e.currentTarget.dataset.id
    const self = this
    wx.showModal({
      title: '删除地点',
      content: '删掉这一条？',
      confirmText: '删除',
      success(res) {
        if (!res.confirm) return
        const trip = store.getActiveTrip()
        removeById(trip.spots, id)
        session.commit(self, trip, present(trip))
      }
    })
  },
  onMarker(e) {
    const trip = this.data.trip
    const ids = this.data.markerSpotIds || []
    const spot = byId(trip.spots, ids[e.detail.markerId])
    if (!spot) return
    wx.showToast({ title: spot.name || '想去', icon: 'none' })
  },
  onTip(e) {
    const trip = this.data.trip
    const tip = byId(trip.tips, e.currentTarget.dataset.id)
    if (!tip) return
    tip.text = e.detail.value
    session.commit(this, trip, present(trip))
  },
  onAddTip() {
    const trip = store.getActiveTrip()
    trip.tips.push({ id: uid('t'), text: '', by: trip.meId })
    session.commit(this, trip, present(trip))
  },
  onDeleteTip(e) {
    const id = e.currentTarget.dataset.id
    const trip = store.getActiveTrip()
    removeById(trip.tips, id)
    session.commit(this, trip, present(trip))
  }
})
