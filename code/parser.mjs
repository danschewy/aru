// The same reader runs in Node and in the offline edition. No host code is evaluated.
export class AruError extends Error {
  constructor(at, message) {
    super(message)
    this.name = 'AruError'
    this.line = at.line
    this.column = at.column
    this.frames = []
  }

  format(source, file = 'Aru') {
    const row = source.split(/\r\n?|\n/)[this.line - 1] ?? ''
    const before = row.slice(0, this.column - 1).replace(/[^\t]/gu, ' ')
    const calls = this.frames.map(({ name, line }) => '  in ' + name + ' called on line ' + line)
    return [file + ':' + this.line + ':' + this.column + '  ' + this.message,
      row, before + '^', ...calls].join('\n')
  }
}

export const digits = ['za', 'zi', 'zu', 'ze', 'zo']
export function readNumber(text) {
  if (/^z[aiueo](?:-z[aiueo])*$/.test(text)) {
    let n = 0
    for (const word of text.split('-')) {
      n = 5 * n + digits.indexOf(word)
      if (!Number.isSafeInteger(n)) return Infinity
    }
    return n
  }
  if (/^\d+(?:\.\d+)?$/.test(text)) return Number(text)
  return NaN
}

const keywords = new Set('si da po ro se ha-da lo pa fi fu ra ka fa ta ga gu ya ge ku'.split(' '))
const operations = new Map([
  ['.+', 1], ['.=', 1], ['ya', 2], ['gu', 3],
  ['ge', 4], ['ku', 4], ['==', 4], ['!=', 4],
  ['<', 5], ['>', 5], ['<=', 5], ['>=', 5],
  ['+', 6], ['-', 6], ['*', 7], ['/', 7], ['%', 7],
])

// A dash between words belongs to the name. A spaced minus sign is subtraction.
const word = /[\p{L}_][\p{L}\p{M}\d_]*(?:-[\p{L}_][\p{L}\p{M}\d_]*)*/uy
const number = /\d+(?:\.\d+)?/y
const symbol = /\.[+=]|[=!<>]=|[.,()\[\]+*/%<>-]/y
const escapes = new Map([['n', '\n'], ['r', '\r'], ['t', '\t'], ['\\', '\\'], ['"', '"'], ["'", "'"]])

export function tokenize(source) {
  if (typeof source !== 'string') throw new TypeError('An Aru program must be text.')
  if (source.length > 65536) throw new AruError({ line: 1, column: 1 }, 'A program can have up to 65,536 characters.')
  const tokens = []
  let i = 0, line = 1, start = 0, depth = 0
  while (i < source.length) {
    const c = source[i]
    if (c === '#') {
      while (i < source.length && !/[\r\n]/.test(source[i])) i++
      continue
    }
    const at = { line, column: i - start + 1, start: i }
    if (c === '\r' || c === '\n') {
      if (!depth && tokens.at(-1)?.kind !== 'end') tokens.push({ ...at, kind: 'end', text: '\n' })
      i += c === '\r' && source[i + 1] === '\n' ? 2 : 1
      line++
      start = i
      continue
    }
    if (/\s/.test(c)) { i++; continue }
    if (c === '"' || c === "'" || c === '“') {
      const close = c === '“' ? '”' : c
      let value = ''
      i++
      while (i < source.length && source[i] !== close && !/[\n\r]/.test(source[i])) {
        if (source[i] === '\\') {
          const escaped = source[++i]
          if (!escapes.has(escaped)) throw new AruError({ line, column: i - start }, 'Unknown escape in text.')
          value += escapes.get(escaped)
        } else value += source[i]
        i++
      }
      if (source[i] !== close) throw new AruError(at, 'Close this text with ' + close + ' on the same line.')
      tokens.push({ ...at, kind: 'text', text: source.slice(at.start, ++i), value })
      continue
    }
    word.lastIndex = number.lastIndex = symbol.lastIndex = i
    const text = word.exec(source)?.[0] ?? number.exec(source)?.[0] ?? symbol.exec(source)?.[0]
    if (!text) {
      const reason = c === '=' ? 'Use ge to compare, si to name a value, or da to change it.'
        : 'Unexpected character “' + String.fromCodePoint(source.codePointAt(i)) + '”.'
      throw new AruError(at, reason)
    }
    if (text === '(' || text === '[') depth++
    if (text === ')' || text === ']') depth = Math.max(0, depth - 1)
    if ((text === '.+' || text === '.=') && tokens.at(-1)?.text === '\n') tokens.pop()
    const value = readNumber(text)
    if (value === Infinity) throw new AruError(at, 'This number is too large.')
    const kind = !Number.isNaN(value) ? 'number' : text === '.' ? 'end'
      : keywords.has(text) ? 'keyword' : /^[\p{L}_]/u.test(text) ? 'name' : 'symbol'
    tokens.push({ ...at, kind, text, value })
    i += text.length
  }
  tokens.push({ line, column: i - start + 1, start: i, kind: 'eof', text: '' })
  return tokens
}

const commands = new Map([['po', 1], ['ro', 1], ['pa', 1], ['se', 4], ['ha-da', 6], ['lo', 2]])
const tooDeep = 'This expression is too deeply nested. Split it into named values with si.'

export function parse(source) {
  const tokens = tokenize(source)
  let index = 0, depth = 0, functions = 0
  const head = () => tokens[index]
  const take = () => tokens[index++]
  const eat = text => head().text === text && take()
  function expect(text, message = 'Expected “' + text + '” here.') {
    if (!eat(text)) throw new AruError(head(), message)
  }
  function name() {
    if (head().kind !== 'name') throw new AruError(head(), 'Expected a name. Choose a word other than a command or number.')
    return take()
  }
  function ending() {
    if (head().kind !== 'end' && head().kind !== 'eof') {
      throw new AruError(head(), 'End the instruction with a line break or a period.')
    }
    while (head().kind === 'end') take()
  }
  function sequence(close, read) {
    const items = []
    if (!eat(close)) {
      do { items.push(read()) } while (eat(','))
      expect(close)
    }
    return items
  }
  function primary() {
    const at = head(), key = at.text
    if (at.kind === 'number' || at.kind === 'text') {
      take()
      return { type: 'literal', at, value: at.value }
    }
    if (eat('(')) {
      const node = expression()
      expect(')')
      return node
    }
    if (eat('[')) return { type: 'list', at, items: sequence(']', expression) }
    if (eat('-')) return { type: 'negative', at, item: expression(8) }
    if (key === 'ka' && tokens[index + 1].text === '(') {
      take()
      take()
      const item = expression()
      expect(')')
      return { type: 'negate', at, item }
    }
    if (eat('ga') || eat('ka') || eat('fa')) {
      return { type: 'literal', at, value: key === 'ga' ? true : key === 'ka' ? false : null }
    }
    if (at.kind === 'name') return { type: 'name', at, name: take().text }
    throw new AruError(at, 'Expected a value, a name, or a call here.')
  }
  function expression(min = 1) {
    if (++depth > 80) throw new AruError(head(), tooDeep)
    let left = primary(), chain = 0
    while (true) {
      const at = head()
      if (eat('(')) {
        left = { type: 'call', at, callee: left, args: sequence(')', expression) }
      } else if (eat('[')) {
        left = { type: 'index', at, target: left, index: expression() }
        expect(']')
      } else {
        const priority = operations.get(at.text)
        if (!priority || priority < min) break
        take()
        left = { type: 'binary', at, op: at.text, left, right: expression(priority + 1) }
      }
      if (++chain > 100) throw new AruError(at, tooDeep)
    }
    depth--
    return left
  }
  function body(owner, branches = false) {
    ending()
    const items = block(branches ? ['ka', 'fa', 'ta'] : ['ta'])
    if (head().kind === 'eof') throw new AruError(owner, 'Close this ' + owner.text + ' block with ta.')
    return items
  }
  function statement() {
    const at = head(), type = at.text
    if (eat('si') || eat('da')) {
      const key = name()
      expect(',', 'Put a comma after the name.')
      return { type, at, key, value: expression() }
    }
    if (eat('fi')) {
      const key = name()
      expect('(')
      const params = sequence(')', name)
      const names = new Set()
      for (const p of params) {
        if (names.has(p.text)) throw new AruError(p, 'This parameter already has a place.')
        names.add(p.text)
      }
      functions++
      const items = body(at)
      functions--
      expect('ta')
      return { type, at, key, params, items }
    }
    if (eat('ra')) {
      const over = expression()
      const key = eat(',') ? name() : null
      const items = body(at)
      expect('ta')
      return { type, at, over, key, items }
    }
    if (eat('fu')) {
      const test = expression()
      const yes = body(at, true)
      const no = eat('ka') ? body(at, true) : []
      const unknown = eat('fa') ? body(at) : null
      expect('ta', 'End fu with ta. Put ka before fa and use each branch only once.')
      return { type, at, test, yes, no, unknown }
    }
    if (commands.has(type)) {
      take()
      if (type === 'pa' && !functions) throw new AruError(at, 'pa gives a value back from inside a fi block.')
      const args = [expression()]
      while (eat(',')) args.push(expression())
      const count = commands.get(type)
      if (args.length !== count) throw new AruError(at, type + ' takes ' + count + (count === 1 ? ' value.' : ' values separated by commas.'))
      return { type, at, args }
    }
    if (type === 'ta' || type === 'ka' || type === 'fa') {
      throw new AruError(at, 'There is no open block for this ' + type + '.')
    }
    // A standalone call is useful for drawing or speaking inside a function.
    const call = expression()
    if (call.type !== 'call') throw new AruError(at, 'Start with an instruction. Use po to show a value.')
    return { type: 'call', at, call }
  }
  function block(stops) {
    if (++depth > 80) throw new AruError(head(), 'There are too many nested blocks.')
    const items = []
    while (head().kind === 'end') take()
    while (head().kind !== 'eof' && !stops.includes(head().text)) {
      items.push(statement())
      ending()
    }
    depth--
    return items
  }
  return block([])
}
