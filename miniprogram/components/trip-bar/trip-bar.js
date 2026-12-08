const store = require('../../utils/store')
const { decorateMembers, suggestName, memberById } = require('../../utils/names')
const { formatCode, inviteText } = require('../../utils/code')
const { uid } = require('../../utils/id')
const cloud = require('../../utils/cloud')

Component({
  properties: {
    trip: {
      type: Object,
      value: null
    }
  },
  data: {
    members: [],
    meta: { title: '', place: '', date: '' },
    codeText: '',
    inviteOpen: false,
    editorOpen: false,
    editorNew: false,
    editorId: '',
    editorName: '',
    editorPlaceholder: '名字',
    editorIsMe: false,
    canDelete: false
  },
  observers: {
    trip(trip) {
      if (!trip) return
      this.setData({
        members: decorateMembers(trip),
        meta: {
          title: trip.meta.title || '',
          place: trip.meta.place || '',
          date: trip.meta.date || ''
        },
        codeText: formatCode(trip.code),
        canDelete: (trip.members || []).length > 1
      })
    }
  },
  methods: {
    noop() {},
    fresh() {
      return store.getActiveTrip()
    },
    persist(trip) {
      store.saveTrip(trip)
      store.touchRecent(trip)
      this.triggerEvent('change')
    },
    onMeta(e) {
      const field = e.currentTarget.dataset.field
      const trip = this.fresh()
      if (!trip || !field) return
      trip.meta[field] = e.detail.value
      this.persist(trip)
    },
    onHome() {
      wx.reLaunch({ url: '/pages/index/index' })
    },
    onInvite() {
      this.setData({ inviteOpen: true })
    },
    closeInvite() {
      this.setData({ inviteOpen: false })
    },
    copyCode() {
      const trip = this.properties.trip
      if (!trip) return
      wx.setClipboardData({ data: formatCode(trip.code) })
    },
    copyAll() {
      const trip = this.properties.trip
      if (!trip) return
      wx.setClipboardData({
        data: inviteText(trip.meta && trip.meta.title, trip.code)
      })
    },
    onSync() {
      const current = cloud.status()
      wx.showModal({
        title: '还在这台手机上',
        content: '这一版只存在这台手机。云开发还没接上（' + current.reason + '），入口在 utils/cloud.js 和 cloudfunctions/tripSync。不会走网页版的同步。',
        showCancel: false,
        confirmText: '知道了'
      })
    },
    onChip(e) {
      const trip = this.properties.trip
      const id = e.currentTarget.dataset.id
      const member = memberById(trip, id)
      if (!member) return
      this._editorName = member.name
      this.setData({
        editorOpen: true,
        editorNew: false,
        editorId: member.id,
        editorName: member.name,
        editorPlaceholder: '名字',
        editorIsMe: trip.meId === member.id
      })
    },
    onAdd() {
      const trip = this.properties.trip
      if (!trip) return
      const suggestion = suggestName((trip.members || []).map((m) => m.name))
      this._editorName = ''
      this.setData({
        editorOpen: true,
        editorNew: true,
        editorId: '',
        editorName: '',
        editorPlaceholder: suggestion,
        editorIsMe: false
      })
    },
    closeEditor() {
      this.setData({ editorOpen: false })
    },
    onEditorName(e) {
      this._editorName = e.detail.value
    },
    onToggleMe() {
      this.setData({ editorIsMe: !this.data.editorIsMe })
    },
    onEditorSave() {
      const trip = this.fresh()
      if (!trip) return
      const typed = (this._editorName != null ? this._editorName : this.data.editorName || '').trim()
      const name = typed || (this.data.editorNew ? this.data.editorPlaceholder : '') || '搭子'
      if (this.data.editorNew) {
        const id = uid('m')
        trip.members.push({ id: id, name: name })
        if (this.data.editorIsMe) trip.meId = id
      } else {
        const member = memberById(trip, this.data.editorId)
        if (!member) return
        member.name = name
        if (this.data.editorIsMe) trip.meId = member.id
        else if (trip.meId === member.id) {
          const other = trip.members.find((m) => m.id !== member.id)
          if (other) trip.meId = other.id
        }
      }
      this.setData({ editorOpen: false })
      this.persist(trip)
    },
    onDeleteMember() {
      const trip = this.fresh()
      if (!trip || trip.members.length < 2) return
      const member = memberById(trip, this.data.editorId)
      if (!member) return
      const self = this
      wx.showModal({
        title: '删除此人',
        content: '删除 ' + member.name + '？',
        confirmText: '删除',
        success(res) {
          if (!res.confirm) return
          const latest = self.fresh()
          if (!latest) return
          latest.members = latest.members.filter((m) => m.id !== member.id)
          if (latest.meId === member.id) latest.meId = latest.members[0].id
          self.setData({ editorOpen: false })
          self.persist(latest)
        }
      })
    }
  }
})
