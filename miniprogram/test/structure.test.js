const assert = require('assert')
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const APPID = 'wx6e127b1a1a9423bf'
const GHID = 'gh_aff49834b86d'

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8')
}

const app = JSON.parse(read('app.json'))
const project = JSON.parse(read('project.config.json'))
const sitemap = JSON.parse(read('sitemap.json'))
JSON.parse(read('cloudfunctions/tripSync/package.json'))
JSON.parse(read('cloudfunctions/tripSync/config.json'))

assert.strictEqual(project.appid, APPID)
assert.strictEqual(project.cloudfunctionRoot, 'cloudfunctions/')
assert.ok(project.description.includes(APPID))
assert.ok(project.description.includes(GHID))
assert.ok(project.description.includes('没有 AppSecret'))
assert.deepStrictEqual(app.pages[0], 'pages/index/index')
assert.deepStrictEqual(
  app.tabBar.list.map((item) => item.text),
  ['清单', '行程', '想去', '账本', '随手记']
)
app.tabBar.list.forEach((item) => {
  assert.ok(app.pages.indexOf(item.pagePath) >= 0, item.pagePath)
  ;['iconPath', 'selectedIconPath'].forEach((key) => {
    const file = path.join(root, item[key])
    const buf = fs.readFileSync(file)
    assert.strictEqual(buf.slice(0, 8).toString('hex'), '89504e470d0a1a0a', item[key])
  })
})
assert.strictEqual(app.usingComponents['trip-bar'], '/components/trip-bar/trip-bar')
assert.ok(sitemap.rules.some((rule) => rule.action === 'disallow'))

app.pages.forEach((page) => {
  ;['js', 'json', 'wxml', 'wxss'].forEach((ext) => {
    assert.ok(fs.existsSync(path.join(root, page + '.' + ext)), page + '.' + ext)
  })
  JSON.parse(read(page + '.json'))
})
;['js', 'json', 'wxml', 'wxss'].forEach((ext) => {
  assert.ok(fs.existsSync(path.join(root, 'components/trip-bar/trip-bar.' + ext)))
})
assert.ok(fs.existsSync(path.join(root, 'cloudfunctions/tripSync/index.js')))
assert.strictEqual(fs.readFileSync(path.join(root, 'assets/pin.png')).slice(0, 8).toString('hex'), '89504e470d0a1a0a')

const cloud = read('utils/cloud.js')
assert.match(cloud, /const ENV_ID = ''/)
assert.match(cloud, /\/\/ wx\.cloud\.init\(\{/)
assert.doesNotMatch(cloud, /^\s*wx\.cloud\.init\(\{/m)

const banned = [
  /touristappid/,
  /wss:\/\//,
  /ntfy\.sh/,
  /appsecret\s*[:=]\s*['"][^'"]+['"]/i,
  /securityJsCode\s*[:=]/i,
  /["']key["']\s*:\s*["'][a-zA-Z0-9]{20,}["']/
]
function walk(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((ent) => {
    if (ent.name === 'node_modules' || ent.name === 'test') return
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) {
      walk(full)
      return
    }
    if (!/\.(js|json|md|wxml|wxss)$/.test(ent.name)) return
    const text = fs.readFileSync(full, 'utf8')
    banned.forEach((re) => {
      assert.strictEqual(re.test(text), false, full + ' matched ' + re)
    })
    const ids = text.match(/wx[0-9a-f]{16}/g) || []
    ids.forEach((id) => assert.strictEqual(id, APPID, full))
    const ghs = text.match(/gh_[0-9a-f]+/g) || []
    ghs.forEach((id) => assert.strictEqual(id, GHID, full))
  })
}
walk(root)

function checkWxml(file) {
  const text = read(file).replace(/<!--[\s\S]*?-->/g, '')
  const stack = []
  const re = /<\/?([a-zA-Z][\w-]*)[^>]*?>/g
  let m
  while ((m = re.exec(text))) {
    const raw = m[0]
    const name = m[1]
    if (raw.startsWith('</')) {
      assert.strictEqual(stack.pop(), name, file + ' closing ' + name)
    } else if (!/\/>$/.test(raw)) {
      stack.push(name)
    }
  }
  assert.deepStrictEqual(stack, [], file + ' unclosed ' + stack.join(','))
}
app.pages.forEach((page) => checkWxml(page + '.wxml'))
checkWxml('components/trip-bar/trip-bar.wxml')

const readme = read('README.md')
assert.ok(readme.includes(APPID))
assert.ok(readme.includes(GHID))
assert.ok(readme.includes('AppSecret'))
assert.ok(readme.includes('备忘录'))
assert.ok(readme.includes('记账'))
assert.ok(readme.includes('云开发'))
assert.ok(readme.includes('备案'))
assert.ok(readme.includes('Web端(JS API)'))
assert.ok(readme.includes('微信小程序'))

console.log('structure ok')
