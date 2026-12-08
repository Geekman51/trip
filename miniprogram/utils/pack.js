/** 清单格子的轮换项，跟网页版同一套。 */

const NEGATIVE = ['不带', '靠你了', '没带', '没有']

const OPTIONS = {
  cash: ['200', '500', '1000'],
  own: ['已带', '没带'],
  ownId: ['已带', '没带', '没有'],
  ownSample: ['已带', '没带', '有小样'],
  share: ['我带', '靠你了', '不带'],
  shareSample: ['我带', '有小样', '靠你了', '不带'],
  med: ['我带', '靠你了']
}

function optionKey(item, category) {
  if (item && item.kind === 'cash') return 'cash'
  const catName = category && category.name ? category.name : ''
  const mode = (item && item.mode) || (category && category.mode) || 'share'
  const own = mode === 'own'
  const care = /洗漱|护肤|化妆/.test(catName)
  if (own) {
    if (/证件/.test(catName)) return 'ownId'
    if (care) return 'ownSample'
    return 'own'
  }
  if (/药/.test(catName)) return 'med'
  if (care) return 'shareSample'
  return 'share'
}

function optionsFor(item, category) {
  return OPTIONS[optionKey(item, category)] || OPTIONS.share
}

function cycleValue(current, item, category) {
  const options = optionsFor(item, category)
  const list = [''].concat(options)
  let i = list.indexOf(current || '')
  if (i < 0) i = 0
  return list[(i + 1) % list.length]
}

function isNegative(value) {
  return NEGATIVE.indexOf(String(value || '').trim()) >= 0
}

function isFilled(value) {
  const v = String(value || '').trim()
  return !!v && !isNegative(v)
}

module.exports = {
  NEGATIVE,
  OPTIONS,
  optionKey,
  optionsFor,
  cycleValue,
  isNegative,
  isFilled
}
