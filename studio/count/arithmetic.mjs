// Aru's five spoken places. Keep the digits in step with language.py and Aru Code.
// The same small reader runs in Numbers, the writing desk and the Node checks.
export const digits = ['za', 'zi', 'zu', 'ze', 'zo']
export const operations = [
  ['ba', '+', 'receive', 'add'],
  ['xa', '−', 'let go', 'subtract'],
  ['ra', '×', 'again', 'multiply'],
  ['pa', '÷', 'give', 'share equally'],
  ['ge', '=', 'same', 'equals'],
  ['ku', '≠', 'different', 'is unequal to'],
  ['do', '<', 'down', 'is less than'],
  ['de', '>', 'up', 'is greater than'],
  ['do-ge', '≤', 'down or equal', 'is at most'],
  ['de-ge', '≥', 'up or equal', 'is at least'],
  ['ra-ra', '^', 'repeat multiplying', 'raise to a power'],
  ['ka', '−', 'negate', 'negative'],
  ['fa-za', '?', 'how many', 'missing number'],
]

const words = new Map(operations.map(([word, sign]) => [word, sign]))
const signs = new Map(operations.filter(([word]) => word !== 'ka').map(([word, sign]) => [sign, word]))
const aliases = new Map(Object.entries({
  '-': '−', '*': '×', '/': '÷', '**': '^', '==': '=', '!=': '≠',
  '<=': '≤', '>=': '≥', x: '?', '·': '×',
}))
const relations = new Set(['=', '≠', '<', '>', '≤', '≥'])
const placePattern = /^z[aiueo](?:-z[aiueo])*$/
const abs = n => n < 0n ? -n : n
const limit = 5n ** 160n
const maxLength = 480

export function spellInteger(n) {
  if (typeof n === 'number' && !Number.isSafeInteger(n)) throw new Error('Use an exact whole number.')
  n = BigInt(n)
  return (n < 0n ? 'ka ' : '') + abs(n).toString(5).split('').map(d => digits[d]).join('-')
}

export function readInteger(text) {
  if (!placePattern.test(text)) throw new Error('Use za, zi, zu, ze or zo. A hyphen joins places.')
  return text.split('-').reduce((n, d) => n * 5n + BigInt(digits.indexOf(d)), 0n)
}

// Commas group thousands in decimal input. Leave malformed groups for the reader to reject.
function normalize(text) {
  return text.toLowerCase().trim().replace(/[‐‑]/g, '-').replace(
    /(?<![\w.,])\d{1,3}(?:,\d{3})+(?![\w,])/g, group => group.replaceAll(',', ''))
}

export function readCount(text) {
  const s = normalize(text)
  const n = /^\d+$/.test(s) ? BigInt(s) : readInteger(s)
  if (n > 15624n) throw new Error('Try a count from 0 to 15,624.')
  return Number(n)
}

// Only for the compact typeface. A forced break inside a ligature would show a
// hyphen as a minus sign. Keep the underlying spelling intact for copying.
export function compactRuns(text) {
  return text.replace(/\bz[aiueo](?:-z[aiueo]){6,}\b/g, word => {
    const places = word.split('-')
    const runs = []
    while (places.length) runs.unshift(places.splice(-6).join('-'))
    return runs.join('\u200b')
  }).replaceAll('-', '\u2011')
}

// Keep every intermediate fraction in lowest terms, with a positive denominator.
function fraction(n, d = 1n) {
  if (!d) throw new Error('You can’t divide by zero. Choose a nonzero number of shares.')
  if (d < 0n) { n = -n; d = -d }
  let a = abs(n), b = d
  while (b) [a, b] = [b, a % b]
  n /= a
  d /= a
  if (abs(n) >= limit || d >= limit) throw new Error('This number needs more than 160 Aru places.')
  return { n, d }
}
const zero = fraction(0n)
const one = fraction(1n)
const add = (a, b) => fraction(a.n * b.d + b.n * a.d, a.d * b.d)
const neg = a => fraction(-a.n, a.d)
const sub = (a, b) => add(a, neg(b))
const mul = (a, b) => fraction(a.n * b.n, a.d * b.d)
const div = (a, b) => fraction(a.n * b.d, a.d * b.n)
const compare = (a, b) => {
  const delta = a.n * b.d - b.n * a.d
  return delta > 0n ? 1 : delta < 0n ? -1 : 0
}

export function written(q) {
  return spellInteger(q.n) + (q.d === 1n ? '' : ' pa ' + spellInteger(q.d))
}
export function ordinary(q) {
  return String(q.n).replace('-', '−') + (q.d === 1n ? '' : '/' + q.d)
}
export function mixed(q) {
  const n = abs(q.n)
  if (n <= q.d || q.d === 1n) return ''
  return (q.n < 0n ? '−' : '') + n / q.d + ' ' + n % q.d + '/' + q.d
}

function literal(s) {
  if (s.startsWith('z')) return fraction(readInteger(s))
  const [whole, part = ''] = s.split('.')
  return fraction(BigInt(whole + part), 10n ** BigInt(part.length))
}

// Each expression represents a*x + b. The question is "fa-za", never a guessed zero.
const scalar = b => ({ a: zero, b })
const scale = (v, factor) => ({ a: mul(v.a, factor), b: mul(v.b, factor) })
const linearOnly = 'Keep the missing number to the first power. Try 2 × ? + 1 = 7.'
function combine(left, op, right) {
  switch (op) {
    case '+': return { a: add(left.a, right.a), b: add(left.b, right.b) }
    case '−': return { a: sub(left.a, right.a), b: sub(left.b, right.b) }
    case '×':
      if (left.a.n && right.a.n) throw new Error(linearOnly)
      return left.a.n ? scale(left, right.b) : scale(right, left.b)
    case '÷':
      if (right.a.n) throw new Error('Put the missing number above the fraction bar. Try ? ÷ 3 = 2.')
      return { a: div(left.a, right.b), b: div(left.b, right.b) }
    case '^': {
      if (right.a.n || (left.a.n && right.b.n !== right.b.d)) throw new Error(linearOnly)
      if (right.b.d !== 1n || abs(right.b.n) > 160n) throw new Error('Use an integer exponent from −160 to 160.')
      if (left.a.n) return left
      const e = right.b.n
      if (!e && !left.b.n) throw new Error('Zero to the zeroth power has no assigned value in this lesson.')
      const base = e < 0n ? div(one, left.b) : left.b
      return scalar(fraction(base.n ** abs(e), base.d ** abs(e)))
    }
  }
}

function tokens(source) {
  if (source.length > maxLength) throw new Error('Use a shorter expression, up to 480 characters.')
  const s = normalize(source).replace(/\.$/, '')
    .replace(/(z[aiueo]|[0-9)])\s*\?$/, '$1').trim()
  if (!s) throw new Error('Write a number or an equation to begin.')
  const pattern = /\s+|[a-z]+(?:-[a-z]+)*|\d+(?:\.\d+)?|\.\d+|\*\*|[=<>!]=|./gy
  const list = []
  for (const [raw] of s.matchAll(pattern)) {
    if (!raw.trim()) continue
    if (/^(?:\d|\.\d)/.test(raw) || placePattern.test(raw)) {
      const value = literal(raw)
      // A decimal becomes a parenthesized fraction, including when raised to a power.
      const ink = value.d === 1n ? written(value) : '(' + written(value) + ')'
      list.push({ sign: 'value', value, ink, print: raw.startsWith('z') ? ordinary(value) : raw })
      continue
    }
    if (raw === 'fa') throw new Error('Fa means “unknown”. Use fa-za to ask how many, or za for zero.')
    const sign = words.get(raw) ?? aliases.get(raw) ?? raw
    if (!signs.has(sign) && sign !== '(' && sign !== ')') {
      throw new Error('I can’t read “' + raw.slice(0, 24) + '”. Try 4 + 1 or zo ba zi.')
    }
    list.push({ sign, raw, ink: signs.get(sign) ?? sign, print: sign })
  }
  return list
}

function join(list, key) {
  return list.map(t => t[key]).join(' ').replace(/\( | \)/g, s => s.trim())
}
const precedence = new Map([['+', 1], ['−', 1], ['×', 2], ['÷', 2], ['^', 4]])
function solve(left, right) {
  // (a*x + b) = (c*x + d) gives (a − c)*x = d − b.
  const a = sub(left.a, right.a), b = sub(right.b, left.b)
  if (!a.n) return { kind: b.n ? 'none' : 'any', a, b }
  const value = div(b, a)
  return { kind: 'solve', value, a, b }
}

export function calculate(source) {
  const list = tokens(source)
  let i = 0, questions = 0
  const peek = () => list[i]?.sign
  const steps = []
  function expression(min = 0) {
    const t = list[i++]
    let result
    if (t?.sign === 'value') result = scalar(t.value)
    else if (t?.sign === '?') { questions++; result = { a: one, b: zero } }
    else if (t?.sign === '(') {
      result = expression()
      if (peek() !== ')') throw new Error('Close the group with a right parenthesis.')
      i++
    } else if (t?.sign === '−' && t.raw !== 'xa') {
      t.ink = 'ka'
      result = scale(expression(3), neg(one))
    } else throw new Error('A number belongs here. Try 2, zu or a group in parentheses.')

    while (precedence.has(peek()) && precedence.get(peek()) >= min) {
      const op = list[i++]
      if (op.raw === 'ka') throw new Error('Ka makes a number negative. Use xa to subtract.')
      const right = expression(precedence.get(op.sign) + (op.sign === '^' ? 0 : 1))
      const left = result
      result = combine(left, op.sign, right)
      if (!left.a.n && !right.a.n) steps.push({ left: left.b, op: op.sign, right: right.b, value: result.b })
    }
    return result
  }
  const left = expression()
  const relation = relations.has(peek()) ? list[i++].sign : null
  const right = relation ? expression() : null
  if (i !== list.length) {
    throw new Error(relations.has(peek()) ? 'Compare two sides at a time.' :
      'Check the spacing and parentheses. Join places with a hyphen, or put an operation between numbers.')
  }
  const common = { ink: join(list, 'ink'), print: join(list, 'print'), steps, relation }
  if (questions) {
    if (relation !== '=') throw new Error('Give the missing number an equality to solve, like ? + 3 = 5.')
    return { ...common, ...solve(left, right) }
  }
  if (!relation) return { ...common, kind: 'value', value: left.b }
  const c = compare(left.b, right.b)
  const truth = { '=': c === 0, '≠': c !== 0, '<': c < 0, '>': c > 0, '≤': c <= 0, '≥': c >= 0 }[relation]
  return { ...common, kind: 'compare', truth, left: left.b, right: right.b }
}

export function answer(result, aru = false) {
  if (result.kind === 'any') return aru ? 'za-ku' : 'Every number works'
  if (result.kind === 'none') return aru ? 'ka' : 'No solution'
  if (result.kind === 'compare') return result.truth ? (aru ? 'ga' : 'Yes') : (aru ? 'ka' : 'No')
  return (result.kind === 'solve' ? (aru ? 'fa-za ge ' : '? = ') : '') +
    (aru ? written(result.value) : ordinary(result.value))
}

// Use the very same line for the calculator, copying and the writing desk.
export function reading(result) {
  let ink = result.ink, print = result.print
  if (result.kind === 'value' && result.steps.length && written(result.value) !== ink) {
    ink += ' ge ' + written(result.value)
    print += ' = ' + ordinary(result.value)
  } else if (result.kind === 'solve' || result.kind === 'any' || result.kind === 'none') {
    print += '   →   ' + answer(result)
  }
  return { ink, print }
}
