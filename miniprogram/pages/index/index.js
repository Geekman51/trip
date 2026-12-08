const store = require('../../utils/store')
const { normalize, formatCode, generateCodeSecure } = require('../../utils/code')
const { seedTrip } = require('../../utils/seed')

const ERR = '邀请码是 8 位字母数字，比如 ABCD-EFGH'

Page({
  data: {
    codeInput: '',
    err: '',
    recent: []
  },
  onShow() {
    this.loadRecent()
  },
  loadRecent() {
    const recent = store.listRecent().map((row) => ({
      code: row.code,
      title: row.title || '未命名行程',
      codeText: formatCode(row.code)
    }))
    this.setData({ recent: recent })
  },
  onCode(e) {
    this.setData({ codeInput: e.detail.value, err: '' })
  },
  onCreate() {
    const self = this
    generateCodeSecure().then((code) => {
      const trip = seedTrip(code)
      store.saveTrip(trip)
      store.touchRecent(trip)
      store.setActive(code)
      self.goPack()
    })
  },
  onEnter() {
    const code = normalize(this.data.codeInput)
    if (!code) {
      this.setData({ err: ERR })
      return
    }
    this.openCode(code, false)
  },
  onOpen(e) {
    const code = e.currentTarget.dataset.code
    if (!code) return
    this.openCode(code, true)
  },
  openCode(code, fromRecent) {
    let trip = store.loadTrip(code)
    let created = false
    if (!trip) {
      trip = seedTrip(code)
      store.saveTrip(trip)
      created = true
    }
    store.touchRecent(trip)
    store.setActive(code)
    if (created && !fromRecent) {
      wx.showToast({ title: '已在本机建好', icon: 'none' })
    }
    this.goPack()
  },
  onRemove(e) {
    const code = e.currentTarget.dataset.code
    store.removeRecent(code)
    this.loadRecent()
    wx.showToast({ title: '已从列表拿掉', icon: 'none' })
  },
  goPack() {
    wx.switchTab({ url: '/pages/pack/pack' })
  }
})
