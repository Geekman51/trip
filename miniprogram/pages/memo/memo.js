const session = require('../../utils/session')
const store = require('../../utils/store')

Page({
  data: {
    trip: null,
    memo: '',
    ready: false
  },
  onShow() {
    const trip = session.openTripOrHome()
    if (!trip) return
    this._memo = trip.meta.memo || ''
    this.setData({ trip: trip, memo: this._memo, ready: true })
  },
  onTripChange() {
    this.flush()
    const trip = store.getActiveTrip()
    if (!trip) return
    this.setData({ trip: trip })
  },
  onMemo(e) {
    this._memo = e.detail.value
  },
  flush() {
    if (this._memo == null) return
    const trip = store.getActiveTrip()
    if (!trip) return
    if ((trip.meta.memo || '') === this._memo) return
    trip.meta.memo = this._memo
    session.commit(this, trip)
  },
  onHide() {
    this.flush()
  },
  onUnload() {
    this.flush()
  }
})
