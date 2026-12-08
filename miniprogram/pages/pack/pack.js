const session = require('../../utils/session')
const store = require('../../utils/store')
const { uid } = require('../../utils/id')
const { byId, removeById } = require('../../utils/doc')
const { decorateMembers } = require('../../utils/names')
const { cycleValue, isFilled } = require('../../utils/pack')

function present(trip) {
  const members = decorateMembers(trip)
  const cats = trip.categories.slice().sort((a, b) => (a.o || 0) - (b.o || 0))
  let total = 0
  let packed = 0
  const categories = cats.map((cat) => {
    const items = trip.items
      .filter((it) => it.catId === cat.id)
      .sort((a, b) => (a.o || 0) - (b.o || 0))
      .map((item) => {
        const mode = item.mode || cat.mode || 'share'
        const cells = members.map((m) => {
          const value = (item.cells && item.cells[m.id]) || ''
          let tone = 'empty'
          if (value) tone = isFilled(value) ? 'ok' : 'neg'
          return {
            memberId: m.id,
            memberName: m.name,
            initial: m.initial,
            color: m.color,
            isMe: m.isMe,
            value: value,
            tone: tone
          }
        })
        total += 1
        if (cells.some((cell) => cell.tone === 'ok')) packed += 1
        return {
          id: item.id,
          name: item.name,
          cash: item.kind === 'cash',
          mode: mode,
          modeLabel: mode === 'own' ? '个人' : '共用',
          cells: cells
        }
      })
    return {
      id: cat.id,
      name: cat.name,
      mode: cat.mode === 'own' ? 'own' : 'share',
      modeLabel: cat.mode === 'own' ? '个人' : '共用',
      items: items
    }
  })
  return { categories: categories, total: total, packed: packed }
}

Page({
  data: {
    trip: null,
    categories: [],
    total: 0,
    packed: 0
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
  onCycle(e) {
    const trip = this.data.trip
    const item = byId(trip.items, e.currentTarget.dataset.itemId)
    const memberId = e.currentTarget.dataset.memberId
    if (!item || !memberId) return
    const cat = byId(trip.categories, item.catId)
    if (!item.cells) item.cells = {}
    item.cells[memberId] = cycleValue(item.cells[memberId] || '', item, cat)
    session.commit(this, trip, present(trip))
  },
  onItemName(e) {
    const trip = this.data.trip
    const item = byId(trip.items, e.currentTarget.dataset.id)
    if (!item) return
    item.name = e.detail.value
    session.commit(this, trip, present(trip))
  },
  onToggleMode(e) {
    const trip = this.data.trip
    const item = byId(trip.items, e.currentTarget.dataset.id)
    if (!item || item.kind === 'cash') return
    const cat = byId(trip.categories, item.catId)
    const mode = item.mode || (cat && cat.mode) || 'share'
    item.mode = mode === 'own' ? 'share' : 'own'
    session.commit(this, trip, present(trip))
  },
  onCatName(e) {
    const trip = this.data.trip
    const cat = byId(trip.categories, e.currentTarget.dataset.id)
    if (!cat) return
    const name = (e.detail.value || '').trim()
    if (name) cat.name = name
    session.commit(this, trip, present(trip))
  },
  onCatMode(e) {
    const trip = this.data.trip
    const cat = byId(trip.categories, e.currentTarget.dataset.id)
    if (!cat) return
    cat.mode = cat.mode === 'own' ? 'share' : 'own'
    session.commit(this, trip, present(trip))
    wx.showToast({
      title: cat.mode === 'own' ? '新物品默认个人' : '新物品默认共用',
      icon: 'none'
    })
  },
  onAddItem(e) {
    const catId = e.currentTarget.dataset.id
    const self = this
    wx.showModal({
      title: '加一件',
      editable: true,
      placeholderText: '物品',
      confirmText: '加上',
      success(res) {
        if (!res.confirm) return
        const name = (res.content || '').trim()
        if (!name) return
        const trip = store.getActiveTrip()
        const cat = byId(trip.categories, catId)
        if (!cat) return
        trip.items.push({
          id: uid('i'),
          catId: catId,
          name: name,
          mode: cat.mode === 'own' ? 'own' : 'share',
          kind: '',
          o: Date.now(),
          cells: {}
        })
        session.commit(self, trip, present(trip))
      }
    })
  },
  onAddCat() {
    const self = this
    wx.showModal({
      title: '新分类',
      editable: true,
      placeholderText: '比如 零食',
      confirmText: '加上',
      success(res) {
        if (!res.confirm) return
        const name = (res.content || '').trim()
        if (!name) return
        const trip = store.getActiveTrip()
        trip.categories.push({
          id: uid('c'),
          name: name,
          mode: 'share',
          o: Date.now()
        })
        session.commit(self, trip, present(trip))
      }
    })
  },
  onDeleteItem(e) {
    const id = e.currentTarget.dataset.id
    const name = e.currentTarget.dataset.name || '这件'
    const self = this
    wx.showModal({
      title: '删除',
      content: '删除「' + name + '」？',
      confirmText: '删除',
      success(res) {
        if (!res.confirm) return
        const trip = store.getActiveTrip()
        removeById(trip.items, id)
        session.commit(self, trip, present(trip))
      }
    })
  },
  onDeleteCat(e) {
    const id = e.currentTarget.dataset.id
    const name = e.currentTarget.dataset.name || '这个分类'
    const self = this
    wx.showModal({
      title: '删除分类',
      content: '删除「' + name + '」和里面的物品？',
      confirmText: '删除',
      success(res) {
        if (!res.confirm) return
        const trip = store.getActiveTrip()
        removeById(trip.categories, id)
        trip.items = trip.items.filter((item) => item.catId !== id)
        session.commit(self, trip, present(trip))
      }
    })
  }
})
