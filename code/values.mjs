import { AruError, digits, readNumber } from './parser.mjs'

// A message has one main line and any number of postscripts. Each line is a
// separate sequence of drafts. Revising the last one cannot erase an earlier one.
export class Message {
  constructor(parts) { this.parts = parts }
  get current() { return this.parts.map(drafts => drafts.at(-1)) }
}

export function asMessage(value, at) {
  if (value instanceof Message) return value
  return new Message([[text(value, at)]])
}

export function typeOf(value) {
  if (value === null) return 'fa'
  if (typeof value === 'boolean') return 'a decision'
  if (typeof value === 'number') return 'a number'
  if (typeof value === 'string') return 'text'
  if (Array.isArray(value)) return 'a list'
  if (value instanceof Message) return 'a message'
  return 'a function'
}

export function numeric(value, at) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new AruError(at, 'Expected a finite number. Got ' + typeOf(value) + '.')
  }
  return value
}
export function finite(value, at) {
  if (!Number.isFinite(value)) throw new AruError(at, 'This calculation has no finite result.')
  return value
}
export function text(value, at) {
  if (typeof value !== 'string') throw new AruError(at, 'Expected text. Got ' + typeOf(value) + '.')
  return value
}
export function decision(value, at) {
  if (value !== null && typeof value !== 'boolean') {
    throw new AruError(at, 'Expected ga, ka or fa. Got ' + typeOf(value) + '.')
  }
  return value
}
export function collection(value, at) {
  if (typeof value === 'string') return Array.from(value)
  if (Array.isArray(value)) return value
  throw new AruError(at, 'Expected text or a list. Got ' + typeOf(value) + '.')
}

// Bound even heavily shared lists such as [x, x] nested many times. A short
// preview for the debugger never changes the result of a calculation.
export function show(value, at, preview = false) {
  const max = preview ? 100 : 65536
  let result = ''
  function write(s) {
    if (result.length + s.length > max) {
      if (!preview) throw new AruError(at, 'This value is too long to print.')
      result += s.slice(0, max - result.length) + '…'
    } else result += s
  }
  function visit(v, level) {
    if (level > 64) {
      if (!preview) throw new AruError(at, 'This list is too deeply nested to print.')
      return write('…')
    }
    if (v === null) return write('fa')
    if (typeof v === 'boolean') return write(v ? 'ga' : 'ka')
    if (typeof v === 'number') return write(String(v))
    if (typeof v === 'string') return write(level ? JSON.stringify(v.slice(0, max + 1)) : v)
    if (Array.isArray(v)) {
      write('[')
      for (let i = 0; i < v.length && result.length <= max; i++) {
        if (i) write(', ')
        if (result.length <= max) visit(v[i], level + 1)
      }
      if (result.length <= max) write(']')
    } else if (v instanceof Message) {
      for (let i = 0; i < v.parts.length && result.length <= max; i++) {
        if (i) write('\n+ ')
        if (result.length <= max) write(v.parts[i].at(-1))
      }
    } else write('<fi ' + v.name + '>')
  }
  visit(value, 0)
  return result
}

export function negate(v) { return v === null ? null : !v }

function same(a, b, at, meter, depth = 0) {
  meter.step(at)
  if (depth > 64) throw new AruError(at, 'This comparison is too deeply nested.')
  if (a === null || b === null) return null
  if (a instanceof Message && b instanceof Message) return same(a.parts, b.parts, at, meter, depth + 1)
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    let result = true
    for (let i = 0; i < a.length; i++) {
      const match = same(a[i], b[i], at, meter, depth + 1)
      if (match === false) return false
      if (match === null) result = null
    }
    return result
  }
  return a === b
}

export function binary(op, a, b, at, meter) {
  if (op === '.+' || op === '.=') {
    const { parts } = asMessage(a, at)
    text(b, at)
    meter.allocate(at, parts.length + parts.at(-1).length)
    return new Message(op === '.+' ? [...parts, [b]]
      : [...parts.slice(0, -1), [...parts.at(-1), b]])
  }
  // The evaluator has already short-circuited a decisive left operand.
  if (op === 'gu' || op === 'ya') {
    decision(b, at)
    if (a !== null || b === (op === 'ya')) return b
    return null
  }
  if (op === 'ge' || op === '==') return same(a, b, at, meter)
  if (op === 'ku' || op === '!=') return negate(same(a, b, at, meter))
  if (op === '+' && typeof a === 'string' && typeof b === 'string') {
    meter.allocate(at, a.length + b.length)
    return a + b
  }
  if (op === '+' && Array.isArray(a) && Array.isArray(b)) {
    meter.allocate(at, a.length + b.length)
    return a.concat(b)
  }
  if ((a === null || b === null) && ['<', '>', '<=', '>='].includes(op)) return null
  numeric(a, at)
  numeric(b, at)
  switch (op) {
    case '<': return a < b
    case '>': return a > b
    case '<=': return a <= b
    case '>=': return a >= b
    case '+': return finite(a + b, at)
    case '-': return finite(a - b, at)
    case '*': return finite(a * b, at)
    case '/':
    case '%':
      if (b === 0) throw new AruError(at, 'Cannot divide by zero.')
      return finite(op === '/' ? a / b : a % b, at)
    default: throw new AruError(at, 'Unknown operation.')
  }
}

function spell(n, at) {
  if (!Number.isSafeInteger(n)) throw new AruError(at, 'za-se needs a whole number in the safe integer range.')
  return (n < 0 ? '-' : '') + Math.abs(n).toString(5).split('').map(d => digits[d]).join('-')
}

export const builtins = new Map([
  ['yo', null], ['ba', null], ['ri', null], ['se-ri', null],
  ['ro-hi', (_, at, meter) => meter.beat],
  ['ve', v => v !== null],
  ['so', (v, at, meter) => {
    const result = show(v, at)
    meter.allocate(at, result.length)
    return result
  }],
  ['so-ti', (v, at) => asMessage(v, at).parts[0].at(-1)],
  ['se-ru', (v, at, meter) => {
    const msg = asMessage(v, at)
    meter.allocate(at, msg.parts.length)
    return msg.current.slice(1)
  }],
  ['so-ri', (v, at) => asMessage(v, at).parts],
  ['fa-za', (v, at, meter) => {
    if (typeof v === 'string') meter.allocate(at, v.length)
    return collection(v, at).length
  }],
  ['za-se', spell],
  ['se-za', (v, at, meter) => {
    meter.allocate(at, text(v, at).length)
    const s = v.trim()
    const n = s.startsWith('-') ? -readNumber(s.slice(1)) : readNumber(s)
    return Number.isFinite(n) ? n : null
  }],
  ['re', (v, at) => {
    const angle = (numeric(v, at) % 1) * Math.PI * 2
    return [Math.cos(angle), Math.sin(angle)].map(x => Math.abs(x) < 1e-15 ? 0 : x)
  }],
  ...['sqrt', 'abs', 'round', 'floor'].map(name =>
    [name, (v, at) => finite(Math[name](numeric(v, at)), at)]),
])
