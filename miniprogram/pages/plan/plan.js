const session = require('../../utils/session')
const store = require('../../utils/store')
const { uid } = require('../../utils/id')
const { byId, removeById } = require('../../utils/doc')

const STATUS = ['未订', '已订', '已付', '已取消']

function statusOf(value) {
  if (value === '已订') return { label: '已订', index: 1, cls: 'st-ok' }
  if (value === '已付') return { label: '已付', index: 2, cls: 'st-paid' }
  if (value === '已取消') return { label: '已取消', index: 3, cls: 'st-x' }
  return { label: '未订', index: 0, cls: 'st-none' }
}

function present(trip) {
  const spotNames = trip.spots.filter((s) => (s.name || '').trim()).map((s) => s.name)
  const books = trip.books.slice().sort((a, b) => (a.o || 0) - (b.o || 0)).map((book) => {
    const st = statusOf(book.status)
    return {
      id: book.id,
      type: book.type || '',
      info: book.info || '',
      date: book.date || '',
      statusLabel: st.label,
      statusIndex: st.index,
      statusClass: st.cls
    }
  })
  const plans = trip.plans.slice().sort((a, b) => {
    const ka = (a.date || '9999-99-99') + ' ' + (a.time || '99:99')
    const kb = (b.date || '9999-99-99') + ' ' + (b.time || '99:99')
    if (ka < kb) return -1
    if (ka > kb) return 1
    return (a.o || 0) - (b.o || 0)
  }).map((plan) => {
    const spot = plan.spotId ? byId(trip.spots, plan.spotId) : null
    return {
      id: plan.id,
      date: plan.date || '',
      time: plan.time || '',
      what: plan.what || '',
      where: plan.where || '',
      linked: !!(spot && spot.name)
    }
  })
  return { books: books, plans: plans, spotNames: spotNames, statusOptions: STATUS }
}

Page({
  data: {
    trip: null,
    books: [],
    plans: [],
    spotNames: [],
    statusOptions: STATUS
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
  onBookText(e) {
    const trip = this.data.trip
    const book = byId(trip.books, e.currentTarget.dataset.id)
    const field = e.currentTarget.dataset.field
    if (!book || !field) return
    book[field] = e.detail.value
    session.commit(this, trip, present(trip))
  },
  onBookDate(e) {
    const trip = this.data.trip
    const book = byId(trip.books, e.currentTarget.dataset.id)
    if (!book) return
    book.date = e.detail.value
    session.commit(this, trip, present(trip))
  },
  onBookStatus(e) {
    const trip = this.data.trip
    const book = byId(trip.books, e.currentTarget.dataset.id)
    if (!book) return
    const label = STATUS[Number(e.detail.value)] || '未订'
    book.status = label === '未订' ? '' : label
    session.commit(this, trip, present(trip))
  },
  onAddBook() {
    const trip = store.getActiveTrip()
    trip.books.push({
      id: uid('b'),
      type: '',
      info: '',
      date: '',
      status: '',
      o: Date.now()
    })
    session.commit(this, trip, present(trip))
  },
  onDeleteBook(e) {
    const id = e.currentTarget.dataset.id
    const self = this
    wx.showModal({
      title: '删除预订',
      content: '删掉这一条？',
      confirmText: '删除',
      success(res) {
        if (!res.confirm) return
        const trip = store.getActiveTrip()
        removeById(trip.books, id)
        session.commit(self, trip, present(trip))
      }
    })
  },
  onPlanText(e) {
    const trip = this.data.trip
    const plan = byId(trip.plans, e.currentTarget.dataset.id)
    const field = e.currentTarget.dataset.field
    if (!plan || !field) return
    plan[field] = e.detail.value
    if (field === 'where') {
      const name = (plan.where || '').trim()
      const spot = trip.spots.find((s) => (s.name || '').trim() === name)
      plan.spotId = spot ? spot.id : ''
    }
    session.commit(this, trip, present(trip))
  },
  onPlanDate(e) {
    const trip = this.data.trip
    const plan = byId(trip.plans, e.currentTarget.dataset.id)
    if (!plan) return
    plan.date = e.detail.value
    session.commit(this, trip, present(trip))
  },
  onPlanTime(e) {
    const trip = this.data.trip
    const plan = byId(trip.plans, e.currentTarget.dataset.id)
    if (!plan) return
    plan.time = e.detail.value
    session.commit(this, trip, present(trip))
  },
  onPickSpot(e) {
    const trip = this.data.trip
    const plan = byId(trip.plans, e.currentTarget.dataset.id)
    const names = trip.spots.filter((s) => (s.name || '').trim())
    const spot = names[Number(e.detail.value)]
    if (!plan || !spot) return
    plan.where = spot.name
    plan.spotId = spot.id
    if (!plan.what) plan.what = spot.name
    session.commit(this, trip, present(trip))
  },
  onAddPlan() {
    const trip = store.getActiveTrip()
    trip.plans.push({
      id: uid('p'),
      date: '',
      time: '',
      what: '',
      where: '',
      spotId: '',
      o: Date.now()
    })
    session.commit(this, trip, present(trip))
  },
  onDeletePlan(e) {
    const id = e.currentTarget.dataset.id
    const self = this
    wx.showModal({
      title: '删除日程',
      content: '删掉这一条？',
      confirmText: '删除',
      success(res) {
        if (!res.confirm) return
        const trip = store.getActiveTrip()
        removeById(trip.plans, id)
        session.commit(self, trip, present(trip))
      }
    })
  }
})
