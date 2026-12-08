/**
 * 云函数 tripSync — 占位，还没实现。
 *
 * 入参：
 *   { action: 'pull', code }
 *   { action: 'push', code, doc }
 *
 * 预期行为：按邀请码读写云数据库集合 trips。
 * 权限走云函数的服务端身份，不要把集合设成所有用户可读写。
 *
 * 不要在这个函数里放 AppSecret / 高德 Key，也不要去连 Nostr 或 ntfy。
 */

exports.main = async (event) => {
  const action = event && event.action ? event.action : ''
  const code = event && event.code ? event.code : ''
  return {
    ok: false,
    todo: true,
    action: action,
    code: code,
    message: '云同步还没接通。小程序 v1 只用本地存储。'
  }
}
