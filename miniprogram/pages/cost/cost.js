const session = require('../../utils/session')
const store = require('../../utils/store')
const { uid } = require('../../utils/id')
const { byId, removeById } = require('../../utils/doc')
const { decorateMembers, memberById } = require('../../utils/names')
const { summarize, formatYuan, participantsOf } = require('../../utils/ledger')

function partsLabel(cost, trip) {
  const all = trip.members
  const picked = participantsOf(cost, all)
  if (!cost.participantIds || !cost.participantIds.length || picked.length === all.length) return '全员'
  if (picked.length <= 2) {
    return picked.map((id) => {
      const m = memberById(trip, id)
      return m ? m.name : ''
    }).filter(Boolean).join('、')
  }
  return picked.length + '人'
}

function present(trip) {
  const members = decorateMembers(trip)
  const payerNames = ['谁付'].concat(members.map((m) => m.name))
  const rows = trip.costs.map((cost) => {
    let payerIndex = 0
    let payerLabel = '谁付'
    members.forEach((m, i) => {
      if (m.id === cost.payerId) {
        payerIndex = i + 1
        payerLabel = m.name
      }
    })
    return {
      id: cost.id,
      what: cost.what || '',
      amt: cost.amt || '',
      payerId: cost.payerId || '',
      payerIndex: payerIndex,
      payerLabel: payerLabel,
      partsLabel: partsLabel(cost, trip)
    }
  })
  const sum = summarize(trip)
  const summary = {
    show: sum.total > 0,
    total: formatYuan(sum.total),
    missingPayer: sum.missingPayer,
    people: members.map((m) => {
      const net = (sum.paid[m.id] || 0) - (sum.owe[m.id] || 0)
      return {
        id: m.id,
        name: m.name,
        color: m.color,
        isMe: m.isMe,
        owe: formatYuan(sum.owe[m.id] || 0),
        net: (net > 0 ? '+' : '') + formatYuan(net),
        pos: net >= 0
      }
    }),
    transfers: sum.transfers.map((row) => {
      const from = memberById(trip, row.from)
      const to = memberById(trip, row.to)
      return {
        text: (from ? from.name : '?') + ' → ' + (to ? to.name : '?') + '  ' + formatYuan(row.cents)
      }
    })
  }
  return {
    rows: rows,
    payerNames: payerNames,
    summary: summary
  }
}

Page({
  data: {
    trip: null,
    rows: [],
    payerNames: ['谁付'],
    summary: { show: false, total: '0', people: [], transfers: [], missingPayer: false },
    partsFor: '',
    partChoices: []
  },
  onShow() {
    this.reload()
  },
  reload() {
    const trip = session.openTripOrHome()
    if (!trip) return
    const partsFor = this.data.partsFor
    const data = Object.assign({ trip: trip }, present(trip))
    if (partsFor && byId(trip.costs, partsFor)) {
      data.partsFor = partsFor
      data.partChoices = choices(trip, byId(trip.costs, partsFor))
    }
    this.setData(data)
  },
  onTripChange() {
    this.reload()
  },
  onText(e) {
    const trip = this.data.trip
    const cost = byId(trip.costs, e.currentTarget.dataset.id)
    const field = e.currentTarget.dataset.field
    if (!cost || !field) return
    cost[field] = e.detail.value
    session.commit(this, trip, present(trip))
  },
  onPayer(e) {
    const trip = this.data.trip
    const cost = byId(trip.costs, e.currentTarget.dataset.id)
    if (!cost) return
    const index = Number(e.detail.value)
    cost.payerId = index <= 0 ? '' : trip.members[index - 1].id
    session.commit(this, trip, present(trip))
  },
  onOpenParts(e) {
    const trip = this.data.trip
    const cost = byId(trip.costs, e.currentTarget.dataset.id)
    if (!cost) return
    this.setData({
      partsFor: cost.id,
      partChoices: choices(trip, cost)
    })
  },
  onTogglePart(e) {
    const trip = this.data.trip
    const cost = byId(trip.costs, this.data.partsFor)
    if (!cost) return
    const id = e.currentTarget.dataset.id
    let picked = participantsOf(cost, trip.members).slice()
    const explicit = !!(cost.participantIds && cost.participantIds.length)
    if (!explicit) picked = trip.members.map((m) => m.id)
    const i = picked.indexOf(id)
    if (i >= 0) picked.splice(i, 1)
    else picked.push(id)
    if (!picked.length || picked.length === trip.members.length) cost.participantIds = null
    else {
      const order = {}
      trip.members.forEach((m, idx) => {
        order[m.id] = idx
      })
      picked.sort((a, b) => order[a] - order[b])
      cost.participantIds = picked
    }
    const extra = present(trip)
    extra.partsFor = cost.id
    extra.partChoices = choices(trip, cost)
    session.commit(this, trip, extra)
  },
  closeParts() {
    this.setData({ partsFor: '', partChoices: [] })
  },
  noop() {},
  onAdd() {
    const trip = store.getActiveTrip()
    trip.costs.push({
      id: uid('k'),
      what: '',
      amt: '',
      payerId: trip.meId || '',
      participantIds: null
    })
    session.commit(this, trip, present(trip))
  },
  onDelete(e) {
    const id = e.currentTarget.dataset.id
    const self = this
    wx.showModal({
      title: '删除这一笔',
      content: '删掉吗？',
      confirmText: '删除',
      success(res) {
        if (!res.confirm) return
        const trip = store.getActiveTrip()
        removeById(trip.costs, id)
        session.commit(self, trip, present(trip))
      }
    })
  }
})

function choices(trip, cost) {
  const picked = {}
  participantsOf(cost, trip.members).forEach((id) => {
    picked[id] = true
  })
  const explicit = !!(cost.participantIds && cost.participantIds.length)
  return trip.members.map((m) => ({
    id: m.id,
    name: m.name,
    on: explicit ? !!picked[m.id] : true
  }))
}
