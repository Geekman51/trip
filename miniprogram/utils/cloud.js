/**
 * 微信云开发同步 —— v1 只留钩子，不真的连。
 *
 * 接通步骤见 miniprogram/README.md。这里只填环境 ID，不要写 AppSecret，
 * 不要把高德 Key 放进来，也不要请求 Nostr 中继或 ntfy。
 * 网页版那套同步留在网页里，小程序走云开发。
 *
 * 接通时：
 *   1. 把 ENV_ID 换成云开发环境 ID（不是密钥）
 *   2. 取消 init() 里 wx.cloud.init 的注释
 *   3. 上传 cloudfunctions/tripSync
 *   4. pullTrip / pushTrip 改为 wx.cloud.callFunction
 *
 * v1 整份文档存在本地。真同步时不要无条件整份覆盖，网页版是按字段合并的。
 */

const ENV_ID = ''

function status() {
  const hasCloud = typeof wx !== 'undefined' && !!wx.cloud
  let reason = 'env-not-configured'
  if (!hasCloud) reason = 'base-library-without-cloud'
  else if (ENV_ID) reason = 'stub'
  return {
    enabled: false,
    envId: ENV_ID,
    transport: 'local',
    reason: reason
  }
}

function init() {
  const current = status()
  if (!current.envId || typeof wx === 'undefined' || !wx.cloud) return current
  // wx.cloud.init({ env: ENV_ID, traceUser: false })
  return current
}

function pullTrip(code) {
  return Promise.resolve({
    ok: false,
    todo: true,
    action: 'pull',
    code: code || '',
    doc: null
  })
}

function pushTrip(trip) {
  return Promise.resolve({
    ok: false,
    todo: true,
    action: 'push',
    code: trip && trip.code ? trip.code : ''
  })
}

module.exports = {
  ENV_ID,
  status,
  init,
  pullTrip,
  pushTrip
}
