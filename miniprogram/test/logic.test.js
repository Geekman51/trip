const assert = require('assert')
const code = require('../utils/code')
const pack = require('../utils/pack')
const ledger = require('../utils/ledger')
const doc = require('../utils/doc')
const seed = require('../utils/seed')
const names = require('../utils/names')

const BANNED = ['I', 'L', 'O', '0', '1']

assert.strictEqual(code.ALPHABET, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789')
assert.strictEqual(code.ALPHABET.length, 31)
BANNED.forEach((ch) => {
  assert.strictEqual(code.ALPHABET.indexOf(ch), -1, ch)
})

for (let n = 0; n < 256; n++) {
  const bytes = [n, n, n, n, n, n, n, n]
  const out = code.codeFromBytes(bytes)
  assert.strictEqual(out.length, 8)
  assert.match(out, code.CODE_RE)
}

assert.strictEqual(code.normalize('abcd-efgh'), 'ABCDEFGH')
assert.strictEqual(code.normalize('  abcd efgh '), 'ABCDEFGH')
assert.strictEqual(code.normalize('ABCD·EFGH'), 'ABCDEFGH')
assert.strictEqual(code.normalize('https://geekman51.github.io/trip/#ABCD-EFGH'), 'ABCDEFGH')
assert.strictEqual(code.normalize('ABCD-EFG1'), '')
assert.strictEqual(code.normalize('ABCD-EFGI'), '')
assert.strictEqual(code.normalize('ABCD-EFGO'), '')
assert.strictEqual(code.normalize('ABCD-EFGL'), '')
assert.strictEqual(code.normalize('ABCD-EFG0'), '')
assert.strictEqual(code.normalize('short'), '')
assert.strictEqual(code.normalize('abcdef0123456789'), 'abcdef0123456789')
assert.strictEqual(code.formatCode('ABCDEFGH'), 'ABCD-EFGH')
assert.strictEqual(code.formatCode('abcdef0123456789'), 'abcdef0123456789')
assert.strictEqual(
  code.inviteText('我们的旅行', 'ABCDEFGH'),
  '一起编辑「我们的旅行」\n邀请码 ABCD-EFGH\n打开小程序，首页输入邀请码就能加入。'
)
assert.strictEqual(code.generateCode(() => 0), 'AAAAAAAA')

function item(token, catName, catMode) {
  const parsed = seed.parseItemToken(token, catMode)
  return {
    item: { kind: parsed.kind, mode: parsed.mode, name: parsed.name },
    category: { name: catName, mode: catMode }
  }
}

function key(token, catName, catMode) {
  const row = item(token, catName, catMode)
  return pack.optionKey(row.item, row.category)
}

assert.strictEqual(key('身份证', '证件', 'own'), 'ownId')
assert.strictEqual(key('现金$', '证件', 'own'), 'cash')
assert.strictEqual(key('耳机!', '电子', 'share'), 'own')
assert.strictEqual(key('牙刷!', '洗漱', 'share'), 'ownSample')
assert.strictEqual(key('牙膏', '洗漱', 'share'), 'shareSample')
assert.strictEqual(key('化妆品!', '护肤化妆', 'share'), 'ownSample')
assert.strictEqual(key('感冒药', '药品', 'share'), 'med')
assert.strictEqual(key('充电宝', '电子', 'share'), 'share')
assert.strictEqual(key('雨伞!', '其他', 'share'), 'own')
assert.deepStrictEqual(pack.cycleValue('', { kind: 'cash', mode: 'own' }, { name: '证件', mode: 'own' }), '200')
assert.strictEqual(pack.cycleValue('200', { kind: 'cash', mode: 'own' }, { name: '证件' }), '500')
assert.strictEqual(pack.cycleValue('1000', { kind: 'cash', mode: 'own' }, { name: '证件' }), '')
assert.strictEqual(pack.isFilled('有小样'), true)
assert.strictEqual(pack.isFilled('靠你了'), false)

const trip = seed.seedTrip('ABCDEFGH')
assert.strictEqual(trip.code, 'ABCDEFGH')
assert.strictEqual(trip.meta.title, '我们的旅行')
assert.strictEqual(trip.members.length, 1)
assert.ok(names.NAMES.indexOf(trip.members[0].name) >= 0)
assert.deepStrictEqual(trip.books.map((b) => b.type), ['去程', '住宿', '返程'])
assert.ok(trip.items.length > 20)
assert.deepStrictEqual(trip.spots, [])
assert.deepStrictEqual(trip.costs, [])

const repaired = doc.normalize({ code: 'ABCDEFGH', members: [], meta: {} })
assert.strictEqual(repaired.members.length, 1)
assert.strictEqual(repaired.meId, repaired.members[0].id)
assert.strictEqual(repaired.meta.title, '我们的旅行')

assert.strictEqual(ledger.toCents('10'), 1000)
assert.strictEqual(ledger.toCents('10.1'), 1010)
assert.strictEqual(ledger.toCents('19.995'), 2000)
assert.strictEqual(ledger.formatYuan(10050), '100.5')
assert.strictEqual(ledger.formatYuan(1), '0.01')

const members = [
  { id: 'a', name: '小仙女' },
  { id: 'b', name: '工具人' },
  { id: 'c', name: '铁憨憨' }
]
const bill = {
  members: members,
  costs: [{ amt: '100', payerId: 'a', participantIds: null }]
}
const sum = ledger.summarize(bill)
assert.strictEqual(sum.total, 10000)
assert.strictEqual(sum.owe.a, 3334)
assert.strictEqual(sum.owe.b, 3333)
assert.strictEqual(sum.owe.c, 3333)
assert.strictEqual(sum.paid.a, 10000)
assert.deepStrictEqual(sum.transfers, [
  { from: 'b', to: 'a', cents: 3333 },
  { from: 'c', to: 'a', cents: 3333 }
])

const unpaid = ledger.summarize({
  members: members,
  costs: [{ amt: '12', payerId: '', participantIds: ['a'] }]
})
assert.strictEqual(unpaid.missingPayer, true)
assert.strictEqual(unpaid.transfers.length, 0)
assert.strictEqual(unpaid.owe.a, 1200)

console.log('logic ok')
