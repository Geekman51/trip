/**
 * 邀请码，和网页版同一套字符表。
 * 去掉 I L O 0 1，免得念的时候和 1 / 0 搞混。
 * v1 只当入口凭证，不当加密密钥；网页版那套 PBKDF2 不搬过来。
 */

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_RE = /^[A-HJKMNP-Z2-9]{8}$/
const LEGACY_RE = /^[a-z0-9]{16,}$/

function codeFromBytes(bytes) {
  let out = ''
  for (let i = 0; i < 8; i++) {
    out += ALPHABET[bytes[i] % ALPHABET.length]
  }
  return out
}

function generateCode(rng) {
  const next = typeof rng === 'function' ? rng : Math.random
  const bytes = []
  for (let i = 0; i < 8; i++) {
    const r = next()
    const idx = Math.min(ALPHABET.length - 1, Math.floor(r * ALPHABET.length))
    bytes.push(idx)
  }
  return codeFromBytes(bytes)
}

function generateCodeSecure() {
  return new Promise((resolve) => {
    if (typeof wx !== 'undefined' && wx.getRandomValues) {
      wx.getRandomValues({
        length: 8,
        success(res) {
          try {
            resolve(codeFromBytes(new Uint8Array(res.randomValues)))
          } catch (err) {
            resolve(generateCode())
          }
        },
        fail() {
          resolve(generateCode())
        }
      })
      return
    }
    resolve(generateCode())
  })
}

function normalize(raw) {
  let s = String(raw || '').trim()
  const hash = s.match(/#([A-Za-z0-9-]+)\s*$/)
  if (hash) s = hash[1]
  const compact = s.toUpperCase().replace(/[\s\-_·.]/g, '')
  if (CODE_RE.test(compact)) return compact
  if (LEGACY_RE.test(s)) return s
  return ''
}

function formatCode(code) {
  if (CODE_RE.test(code)) return code.slice(0, 4) + '-' + code.slice(4)
  return code || ''
}

function inviteText(title, code) {
  const name = title && String(title).trim() ? String(title).trim() : '旅行'
  return '一起编辑「' + name + '」\n邀请码 ' + formatCode(code) + '\n打开小程序，首页输入邀请码就能加入。'
}

module.exports = {
  ALPHABET,
  CODE_RE,
  LEGACY_RE,
  codeFromBytes,
  generateCode,
  generateCodeSecure,
  normalize,
  formatCode,
  inviteText
}
