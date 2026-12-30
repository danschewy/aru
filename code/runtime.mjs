import { AruError, parse } from './parser.mjs'
import { Message, binary, builtins, collection, decision, finite, negate, numeric, show, text, typeOf } from './values.mjs'

export { AruError, parse, tokenize } from './parser.mjs'
export { show } from './values.mjs'

export const inks = { i: '#ae4125', u: '#086858', a: '#28241f', le: '#c0842c', he: '#5066a0' }

class Scope {
  cells = new Map()
  constructor(parent) { this.parent = parent }
  bind(key, v) {
    if (this.cells.has(key.text)) throw new AruError(key, '“' + key.text + '” already has a value here. Use da to change it.')
    this.cells.set(key.text, [v])
  }
  find(key) {
    for (let env = this; env; env = env.parent) {
      if (env.cells.has(key.text)) return env.cells.get(key.text)
    }
    throw new AruError(key, 'Unknown name “' + key.text + '”. Give it a value with si or put text in quotes.')
  }
}

class Meter {
  steps = 0
  beat = 0
  space = 0
  events = 0
  step(at) {
    if (++this.steps > 250000) throw new AruError(at, 'Run stopped after 250,000 steps. Check the loop or recursion.')
  }
  allocate(at, size) {
    this.space += size
    if (this.space > 4000000) throw new AruError(at, 'This run is building too much text or list data.')
  }
  event(at, kind, props = {}) {
    if (++this.events > 8192) throw new AruError(at, 'Run stopped at the limit of 8,192 events.')
    return { kind, line: at.line, beat: this.beat, ...props }
  }
}

function range(v, low, high, at, label) {
  numeric(v, at)
  if (v < low || v > high) throw new AruError(at, label + ' must be between ' + low + ' and ' + high + '.')
  return v
}

function ink(v, at) {
  if (typeof v === 'string' && Object.hasOwn(inks, v)) return inks[v]
  if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) return v
  throw new AruError(at, 'Choose an ink “i”, “u”, “a”, “le”, “he” or a six-digit hex color.')
}

function say(value, at, meter) {
  const result = show(value, at)
  meter.allocate(at, result.length)
  if (value instanceof Message) {
    for (const part of value.parts) for (const version of part) meter.allocate(at, version.length + 1)
    return meter.event(at, 'say', { text: result, parts: value.parts })
  }
  return meter.event(at, 'say', { text: result })
}

function effect({ type, at }, args, meter) {
  const [a, b, c, d, e, f] = args
  const coord = v => range(v, -10000, 10000, at, 'Coordinate')
  const size = v => range(v, 0, 1000, at, 'Size')
  switch (type) {
    case 'po': return say(a, at, meter)
    case 'ro': {
      const duration = range(a, 0, 1000000, at, 'A wait in beats')
      meter.beat = finite(meter.beat + duration, at)
      return meter.event(at, 'beat', { duration })
    }
    case 'se': return meter.event(at, 'dot', { x: coord(a), y: coord(b), radius: size(c), ink: ink(d, at) })
    case 'ha-da': return meter.event(at, 'line', {
      x1: coord(a), y1: coord(b), x2: coord(c), y2: coord(d), width: size(e), ink: ink(f, at),
    })
    case 'lo': return meter.event(at, 'tone', {
      hz: range(a, 20, 12000, at, 'Frequency in Hz'), duration: range(b, 0.01, 64, at, 'Note length in beats'),
    })
  }
}

function answer(mode, reply, at) {
  if (mode === 'ba') return reply == null ? null : text(reply, at)
  if (reply == null) return null
  switch (text(reply, at).trim()) {
    case 'ga': return true
    case 'ka': return false
    case 'fa':
    case '': return null
    default: throw new AruError(at, 'Answer yo with ga, ka or fa.')
  }
}

// The only interaction with the outside world is this event stream. On 'ask'
// the caller resumes the same lexical environment with iterator.next(reply).
export function* execute(source, { trace = false } = {}) {
  const program = parse(source)
  const meter = new Meter()
  const core = new Scope()
  for (const [name, fn] of builtins) core.bind({ text: name }, { name, native: true, fn })
  let calls = 0, depth = 0, traced = 0

  function* mark(node, detail = '') {
    if (!trace || traced > 10000) return
    const op = ++traced > 10000 ? 'limit' : node.type
    yield { kind: 'step', op, detail, line: node.at.line, beat: meter.beat, depth: calls }
  }

  function* values(items, scope) {
    const result = []
    for (const item of items) result.push(yield* evaluate(item, scope))
    return result
  }

  function* call(node, scope) {
    const fn = yield* evaluate(node.callee, scope)
    const at = node.callee.at
    if (fn == null || (!fn.native && !fn.params)) throw new AruError(at, 'Cannot call ' + typeOf(fn) + '.')
    const count = fn.native ? (fn.name === 'ro-hi' ? 0 : 1) : fn.params.length
    if (node.args.length !== count) throw new AruError(at, fn.name + ' expects ' + count + (count === 1 ? ' argument.' : ' arguments.'))
    if (fn.native && (fn.name === 'ri' || fn.name === 'se-ri')) {
      const item = node.args[0]
      if (item.type !== 'name') throw new AruError(item.at, fn.name + ' needs the name of a value.')
      const history = scope.find(item.at)
      if (fn.name === 'ri') return history.at(-2) ?? null
      meter.allocate(at, history.length)
      return history.slice()
    }
    const args = yield* values(node.args, scope)
    if (fn.native) {
      if (fn.fn) return fn.fn(args[0], at, meter)
      const prompt = text(args[0], at)
      meter.allocate(at, prompt.length)
      const reply = yield meter.event(at, 'ask', { mode: fn.name, prompt })
      const v = answer(fn.name, reply, at)
      if (typeof v === 'string') meter.allocate(at, v.length)
      yield meter.event(at, 'answer', { mode: fn.name, value: v })
      return v
    }
    if (++calls > 64) throw new AruError(at, 'More than 64 calls are active. Check where the function stops.')
    try {
      const env = new Scope(fn.scope)
      fn.params.forEach((key, i) => env.bind(key, args[i]))
      const result = yield* block(fn.items, env)
      return result?.value ?? null
    } catch (error) {
      if (error instanceof AruError && error.frames.length < 8) error.frames.push({ name: fn.name, line: at.line })
      throw error
    } finally { calls-- }
  }

  function* evaluate(node, scope) {
    const { at } = node
    meter.step(at)
    if (++depth > 256) throw new AruError(at, 'Too many nested expressions. Split the work into smaller steps.')
    try {
      switch (node.type) {
        case 'literal': return node.value
        case 'name': return scope.find(at).at(-1)
        case 'list': return yield* values(node.items, scope)
        case 'negative': return -numeric(yield* evaluate(node.item, scope), at)
        case 'negate': return negate(decision(yield* evaluate(node.item, scope), at))
        case 'call': return yield* call(node, scope)
        case 'index': {
          const obj = yield* evaluate(node.target, scope)
          const i = yield* evaluate(node.index, scope)
          if (typeof obj === 'string') meter.allocate(at, obj.length)
          const seq = collection(obj, at)
          if (!Number.isInteger(i) || i < 0 || i >= seq.length) {
            throw new AruError(at, 'Index out of range. Counting starts at 0 and there are ' + seq.length + ' items.')
          }
          return seq[i]
        }
        case 'binary': {
          const a = yield* evaluate(node.left, scope)
          if (node.op === 'gu' && decision(a, at) === false) return false
          if (node.op === 'ya' && decision(a, at) === true) return true
          const b = yield* evaluate(node.right, scope)
          return binary(node.op, a, b, at, meter)
        }
      }
    } finally { depth-- }
  }

  function* block(items, env) {
    // Blocks can nest inside each recursive call. Count them against the
    // same stack budget as expressions, even when their tests are trivial.
    if (++depth > 256) throw new AruError(items[0]?.at ?? { line: 1, column: 1 }, 'Too many nested calls or blocks.')
    try { return yield* statements(items, env) }
    finally { depth-- }
  }

  function* statements(items, env) {
    for (const node of items) {
      const { at, type, key } = node
      meter.step(at)
      switch (type) {
        case 'si':
        case 'da': {
          const cell = type === 'da' ? env.find(key) : null
          const value = yield* evaluate(node.value, env)
          if (cell) cell.push(value)
          else env.bind(key, value)
          if (trace && traced <= 10000) {
            const before = cell ? show(cell.at(-2), at, true) + ' → ' : ''
            yield* mark(node, key.text + ' = ' + before + show(value, at, true))
          }
          break
        }
        case 'fi':
          env.bind(key, { name: key.text, params: node.params, items: node.items, scope: env })
          if (trace) yield* mark(node, key.text)
          break
        case 'call':
          if (trace) yield* mark(node)
          yield* evaluate(node.call, env)
          break
        case 'fu': {
          const v = decision(yield* evaluate(node.test, env), at)
          if (trace) yield* mark(node, show(v, at))
          if (v === null && !node.unknown) throw new AruError(at, 'The answer is fa. Add a fa branch before ta.')
          const branch = v === null ? node.unknown : v ? node.yes : node.no
          const result = yield* block(branch, new Scope(env))
          if (result) return result
          break
        }
        case 'ra': {
          const v = yield* evaluate(node.over, env)
          const number = typeof v === 'number'
          if (number && (!Number.isSafeInteger(v) || v < 0)) throw new AruError(at, 'ra needs a nonnegative whole count, a list or text.')
          if (typeof v === 'string') meter.allocate(at, v.length)
          const seq = number ? null : collection(v, at)
          const n = number ? v : seq.length
          if (trace && !n) yield* mark(node, '0')
          for (let i = 0; i < n; i++) {
            meter.step(at)
            const item = number ? i + 1 : seq[i]
            const local = new Scope(env)
            if (key) local.bind(key, item)
            if (trace) yield* mark(node, key ? key.text + ' = ' + show(item, at, true) : String(i + 1))
            const result = yield* block(node.items, local)
            if (result) return result
          }
          break
        }
        default: {
          const args = yield* values(node.args, env)
          if (trace && traced <= 10000) yield* mark(node, args.map(v => show(v, at, true)).join(', '))
          if (type === 'pa') return { value: args[0] }
          yield effect(node, args, meter)
        }
      }
    }
  }

  yield* block(program, new Scope(core))
  return { beat: meter.beat, steps: meter.steps }
}

// Deterministic replay for an editor, tests, or any other host. A missing reply
// suspends the program. An explicit null is the decision fa.
export function run(source, { replies = [], trace = false } = {}) {
  const iterator = execute(source, { trace })
  const events = []
  let index = 0, next = iterator.next()
  while (!next.done) {
    const event = next.value
    events.push(event)
    if (event.kind === 'ask' && index >= replies.length) {
      iterator.return()
      return { events, waiting: event, beat: event.beat }
    }
    next = iterator.next(event.kind === 'ask' ? replies[index++] : undefined)
  }
  return { events, waiting: null, ...next.value }
}
