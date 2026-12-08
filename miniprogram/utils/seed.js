const { uid } = require('./id')
const { suggestName } = require('./names')

/**
 * 和网页版新建行程时塞进去的默认清单、三段预订一致。
 * 想去 / 账本 / 随手记留空。
 */
const PACK_SEED = [
  ['证件', 'own', '身份证 驾照 银行卡 学生证 现金$'],
  ['电子', 'share', '充电宝 充电器 数据线 自拍杆 耳机!'],
  ['洗漱', 'share', '牙刷! 牙膏 洗发水 沐浴露 洗面奶 洗脸巾 一次性毛巾! 一次性马桶垫'],
  ['护肤化妆', 'share', '卸妆 防晒 面膜 护肤品! 化妆品!'],
  ['衣物', 'own', '换洗衣物 睡衣 内衣/袜子 外套 拖鞋'],
  ['药品', 'share', '感冒药 肠胃药 晕车药 创可贴'],
  ['其他', 'share', '纸巾/湿巾 折叠衣架 雨伞! 水杯! 收纳袋!']
]

const BOOK_SEED = ['去程', '住宿', '返程']

function parseItemToken(token, catMode) {
  const kind = token.endsWith('$') ? 'cash' : ''
  let mode = catMode
  if (token.endsWith('!') || token.endsWith('$')) mode = 'own'
  else if (token.endsWith('*')) mode = 'share'
  const name = token.replace(/[!*$]$/, '')
  return { name, mode, kind }
}

function seedTrip(code) {
  const meId = uid('m')
  const categories = []
  const items = []
  PACK_SEED.forEach((row, ci) => {
    const catId = uid('c')
    categories.push({ id: catId, name: row[0], mode: row[1], o: ci + 1 })
    row[2].split(' ').forEach((token, ii) => {
      const parsed = parseItemToken(token, row[1])
      items.push({
        id: uid('i'),
        catId: catId,
        name: parsed.name,
        mode: parsed.mode,
        kind: parsed.kind,
        o: ii + 1,
        cells: {}
      })
    })
  })
  const books = BOOK_SEED.map((type, i) => ({
    id: uid('b'),
    type: type,
    info: '',
    date: '',
    status: '',
    o: i + 1
  }))
  return {
    v: 1,
    code: code,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    meta: {
      title: '我们的旅行',
      place: '',
      date: '',
      memo: ''
    },
    meId: meId,
    members: [{ id: meId, name: suggestName([]) }],
    categories: categories,
    items: items,
    books: books,
    plans: [],
    spots: [],
    tips: [],
    costs: []
  }
}

module.exports = {
  PACK_SEED,
  BOOK_SEED,
  parseItemToken,
  seedTrip
}
