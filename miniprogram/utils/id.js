let seq = 0

function uid(prefix) {
  seq += 1
  const rand = Math.random().toString(36).slice(2, 7)
  return prefix + seq.toString(36) + rand
}

module.exports = { uid }
