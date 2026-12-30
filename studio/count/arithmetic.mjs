import { Exact } from './exact.mjs'
import { Polynomial } from './polynomial.mjs'

const X = Exact, P = Polynomial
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
  ['re-de', 'i', 'orbit up', 'imaginary unit'],
  ['ra-ri', '√', 'turn back', 'principal square root'],
  ['re-ka', 'conj', 'reverse orbit', 'complex conjugate'],
  ['hu-za', 'abs', 'far from zero', 'distance from zero'],
  ['hu-ra', 'norm', 'distance repeated', 'squared distance'],
  ['ti-za', 'real', 'stay and count', 'real part'],
  ['re-za', 'imag', 'orbit and count', 'imaginary coefficient'],
  ['re', 'turn', 'orbit', 'point on the unit circle'],
  ['we-du', 'cos', 'wave right', 'cosine in turns'],
  ['we-de', 'sin', 'wave up', 'sine in turns'],
  ['da-pa', 'diff', 'change divided', 'derivative or slope at a point'],
  ['ve-za', 'at', 'check a number', 'value at a point'],
  ['ba-wu', 'int', 'gather a flow', 'definite integral'],
  ['ba-ra', 'sum', 'add again', 'sum over whole steps'],
]

const words = new Map(operations.map(([word, sign]) => [word, sign]))
const signs = new Map(operations.filter(([word]) => word !== 'ka').map(([word, sign]) => [sign, word]))
const aliases = new Map(Object.entries({
  '-': '−', '*': '×', '/': '÷', '**': '^', '==': '=', '!=': '≠',
  '<=': '≤', '>=': '≥', x: '?', '·': '×', 'ⅈ': 'i',
  sqrt: '√', '∫': 'int', '∑': 'sum', 'σ': 'sum', '∂': 'diff', slope: 'diff',
  'ha-bi': '(', 'ha-pi': ')', ru: ',', ';': ',', ya: 'or',
}))
signs.set('or', 'ya')
const relations = new Set(['=', '≠', '<', '>', '≤', '≥'])
const placePattern = /^z[aiueo](?:-z[aiueo])*$/
const abs = n => n < 0n ? -n : n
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
  // A comma in a multi-argument function separates its arguments, even in
  // sum(x,1,100). Write ungrouped decimal integers inside these calls.
  text = text.toLowerCase().trim().replace(/[‐‑]/g, '-').replaceAll('\u200b','')
  if (/\b(?:diff|slope|int|sum|at|ba-wu|ba-ra|da-pa|ve-za)\b|[∫∑σ∂]/.test(text)) return text
  return text.replace(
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

// Read back the simplified result in either notation. An imaginary or
// radical coefficient stays attached to its factor when the line is copied.
const byRadicand = ([a], [b]) => (a<0n) !== (b<0n) ? (a<0n ? 1 : -1) :
  abs(a)<abs(b) ? -1 : abs(a)>abs(b) ? 1 : 0
function joinTerm(out, negative, term, aru) {
  if (!out) return (negative ? (aru ? 'ka ' : '−') : '') + term
  return out + (negative ? (aru ? ' xa ' : ' − ') : (aru ? ' ba ' : ' + ')) + term
}
function format(value, aru) {
  const num = aru ? spellInteger : String
  let out = ''
  for (const [k,{ n,d }] of [...X.exact(value)].sort(byRadicand)) {
    const parts = []
    if (abs(n)!==1n || k===1n) parts.push(num(abs(n)))
    if (abs(k)>1n) parts.push(aru ? 'ra-ri (' + num(abs(k)) + ')' : '√' + num(abs(k)))
    if (k<0n) parts.push(aru ? 're-de' : 'i')
    let term = parts.join(aru ? ' ra ' : '')
    if (d!==1n) term += (aru ? ' pa ' : '/') + num(d)
    out = joinTerm(out, n<0n, term, aru)
  }
  return out || num(0n)
}
export const written = value => format(value, true)
export const ordinary = value => format(value, false)
export function mixed(q) {
  if (q instanceof Map) return ''
  const n = abs(q.n)
  if (n <= q.d || q.d === 1n) return ''
  return (q.n < 0n ? '−' : '') + n / q.d + ' ' + n % q.d + '/' + q.d
}
export function polynomial(p, aru = false) {
  let out = ''
  for (let j = P.degree(p); j >= 0; j--) {
    const v = p.c[j]
    if (!v.size) continue
    const negative = [...v].sort(byRadicand)[0][1].n < 0n
    const z = negative ? X.neg(v) : v, q = X.scalar(z)
    let term = format(z, aru)
    if (j) {
      if (q.n===1n && q.d===1n) term = ''
      else {
        if (q.d!==1n) term = '(' + term + ')'
        if (aru) term += ' ra '
      }
      term += aru ? 'fa-za' : 'x'
      if (j>1) term += aru ? ' ra-ra ' + spellInteger(j) : '^' + j
    } else if (z.size>1 && (negative || out)) term = '(' + term + ')'
    out = joinTerm(out, negative, term, aru)
  }
  return out || (aru ? 'za' : '0')
}
function literal(s) {
  if (s.startsWith('z')) return X.check(X.of(readInteger(s)))
  const [whole, part = ''] = s.split('.')
  return X.check(X.of(BigInt(whole + part), 10n ** BigInt(part.length)))
}

// Use the same turn convention as Aru Code. Keep this table to multiples
// of 15 degrees, built from the two familiar angles 30° and 45°.
function turn(t) {
  const q = X.scalar(t)
  if (!q.d || (24n*q.n)%q.d) throw new Error('Use whole multiples of 1/24 of a turn here, such as 1/4, 1/6 or 1/8.')
  const tick = ((24n*q.n/q.d)%24n+24n)%24n
  const half = X.of(1,2)
  const thirty = X.mul(half, X.add(X.root(X.of(3)), X.i))
  const fortyFive = X.mul(X.mul(half, X.root(X.of(2))), X.add(X.one, X.i))
  return X.power(X.mul(fortyFive, X.conj(thirty)), tick)
}
const unary = new Map([
  ['√', X.root], ['conj', X.conj], ['abs', X.magnitude], ['norm', X.norm],
  ['real', X.re], ['imag', X.im], ['turn', turn],
  ['cos', t => X.re(turn(t))], ['sin', t => X.im(turn(t))],
])
const arities = new Map([['at', [2]], ['diff', [1,2]], ['int', [3]], ['sum', [3]]])
function call(name, args) {
  if (unary.has(name)) {
    if (args.length!==1) throw new Error('Give ' + name + ' one value in parentheses.')
    return P.constant(unary.get(name)(P.number(args[0])))
  }
  const [p, ...inputs] = args
  if (!arities.get(name).includes(args.length)) {
    const example = { diff:'diff(x^2) or diff(x^2, 3)', at:'at(x^2, 3)', int:'int(x^2, 0, 1)', sum:'sum(x^2, 1, 5)' }[name]
    throw new Error('Check the number of inputs. Try ' + example + '.')
  }
  const [a,b] = inputs.map(P.number)
  if (name==='diff') {
    const d = P.derivative(p)
    return a ? P.constant(P.evaluate(d,a)) : d
  }
  if (name==='at') return P.constant(P.evaluate(p,a))
  return P.constant(name==='int' ? P.integral(p,a,b) : P.sum(p,a,b))
}
const superscript = '⁰¹²³⁴⁵⁶⁷⁸⁹'
function tokens(source) {
  if (source.length > maxLength) throw new Error('Use a shorter expression, up to 480 characters.')
  // A decimal coefficient can touch i or x. Preserve the hyphens in
  // Aru spellings such as zi-zo, ra-ri and re-de when splitting a minus.
  const text = normalize(source).replace(/\.$/, '')
  const aru = /\b(?:z[aiueo]|fa-za|re-de)\b/.test(text)
  const s = (aru ? text : text.replace(/(?<![a-z])(ix|xi)(?![a-z])/g, pair=>pair[0]+' '+pair[1]))
    .replace(/(?<![a-z])([ix])-(?=[a-z])/g, '$1 − ')
    .replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, raw => '^' + [...raw].map(c=>c==='⁻' ? '−' : superscript.indexOf(c)).join(''))
    .replace(/(z[aiueo]|[0-9)]|re-de|[0-9]i|\bi)\s*\?$/, '$1').trim()
  if (!s) throw new Error('Write a number or an equation to begin.')
  const pattern = /\s+|[a-z]+(?:-[a-z]+)*|\d+(?:\.\d+)?|\.\d+|\*\*|[=<>!]=|./gy
  const list = []
  for (const [raw] of s.matchAll(pattern)) {
    if (!raw.trim()) continue
    if (/^(?:\d|\.\d)/.test(raw) || placePattern.test(raw)) {
      const value = literal(raw)
      const ink = X.scalar(value).d===1n ? written(value) : '(' + written(value) + ')'
      list.push({ sign: 'value', value, ink, raw, print: raw.startsWith('z') ? ordinary(value) : raw })
      continue
    }
    if (raw === 'fa') throw new Error('Fa means “unknown”. Use fa-za to ask how many, or za for zero.')
    const sign = words.get(raw) ?? aliases.get(raw) ?? raw
    if (!signs.has(sign) && !['(', ')', ','].includes(sign)) {
      throw new Error('I can’t read “' + raw.slice(0, 24) + '”. Try 4 + 1 or zo ba zi.')
    }
    list.push({ sign, raw, ink: signs.get(sign) ?? sign, print: sign })
  }
  // Accept ordinary algebraic juxtaposition. Always pronounce ra. Avoid
  // guessing which side of a slash an adjacent factor belongs to.
  const expanded = []
  for (let j=0; j<list.length; j++) {
    const here = list[j], prev = list[j-1]
    if (prev && ['value',')','i','?'].includes(prev.sign) &&
        (['i','x','√','sqrt'].includes(here.raw) ||
         here.raw==='(' && (prev.sign!=='value' || list.some(t => ['i','?'].includes(t.sign))))) {
      expanded.push({ sign:'×', print:'×', ink:'ra', implicit:true })
    }
    expanded.push(here)
  }
  return expanded
}
function join(list, key) {
  return list.map(t => t[key]).join(' ').replace(/\( | \)| ,/g, s => s.trim())
}
const precedence = new Map([['+', 1], ['−', 1], ['×', 2], ['÷', 2], ['^', 4]])
export function calculate(source) {
  const list = tokens(source)
  let i = 0, advanced = false, differentiated = false
  const peek = () => list[i]?.sign
  const steps = [], notes = []
  function checked(p) {
    for (const v of p.c) X.check(v)
    return p
  }
  function expression(min = 0) {
    const t = list[i++]
    let result
    if (t?.sign === 'value') result = P.constant(t.value)
    else if (t?.sign === '?') result = P.variable
    else if (t?.sign === 'i') {
      advanced = true
      result = P.constant(X.i)
    } else if (t?.sign === '(') {
      result = expression()
      if (peek() !== ')') throw new Error('Close the group with a right parenthesis.')
      i++
    } else if (t?.sign === '−' && t.raw !== 'xa') {
      t.ink = 'ka'
      result = P.scale(expression(3), X.of(-1))
    } else if (unary.has(t?.sign) || arities.has(t?.sign)) {
      advanced = true
      const args = []
      if (peek()==='(') {
        i++
        args.push(expression())
        while (peek()===',') { i++; args.push(expression()) }
        if (peek()!==')') throw new Error('Close the function with a right parenthesis. Separate its inputs with commas.')
        i++
      } else if (t.sign==='√') args.push(expression(5))
      else throw new Error('Put the inputs to ' + t.sign + ' in parentheses.')
      if (t.raw==='slope' && args.length!==2) throw new Error('Give the slope a point, as in slope(x^2, 3).')
      result = checked(call(t.sign,args))
      const [p, a, b] = args
      if (t.sign==='diff') {
        differentiated = true
        notes.push('Multiply each coefficient by its power and lower that power by one. The derivative is ' +
          polynomial(P.derivative(p)) + '.' + (a ? ' Substitute ' + polynomial(a) + ' for x.' : ''))
      } else if (t.sign==='int') {
        notes.push('An antiderivative is F(x) = ' + polynomial(P.primitive(p)) +
          '. Subtract F(' + polynomial(a) + ') from F(' + polynomial(b) + ') to get ' + polynomial(result) + '.')
      } else if (t.sign==='sum') {
        const n = X.scalar(b.c[0]).n - X.scalar(a.c[0]).n + 1n
        notes.push(n>0n ? 'Add ' + polynomial(p) + ' at every integer from ' + polynomial(a) + ' through ' +
          polynomial(b) + '. That gives ' + n + (n===1n ? ' term.' : ' terms.') :
          'No integers lie in this increasing range. The empty sum is zero.')
      } else if (t.sign==='√') {
        notes.push('The principal square root is ' + polynomial(result) +
          '. Squaring it gives ' + polynomial(p) + '.')
      } else if (t.sign==='conj') notes.push('Reflect the point across the real axis. Only the imaginary part changes sign.')
      else if (t.sign==='abs' || t.sign==='norm') {
        notes.push('Square the two coordinates and add. The squared distance is ' + ordinary(X.norm(p.c[0])) +
          (t.sign==='abs' ? '. Take its nonnegative square root.' : '.'))
      } else if (t.sign==='at') notes.push('Replace each x in ' + polynomial(p) + ' with ' + polynomial(a) + '.')
      else if (['cos','sin','turn'].includes(t.sign)) notes.push('Count turns counterclockwise from 1. One full turn is 360°.')
    } else throw new Error('A number belongs here. Try 2, zu or a group in parentheses.')

    while (precedence.has(peek()) && precedence.get(peek()) >= min) {
      const op = list[i++]
      if (op.raw === 'ka') throw new Error('Ka makes a number negative. Use xa to subtract.')
      const right = expression(precedence.get(op.sign) + (op.sign === '^' ? 0 : 1))
      if (op.sign==='÷' && list[i]?.implicit) {
        throw new Error('Make the division clear. Write (1/2)i or 1/(2i), or use × between factors.')
      }
      const left = result
      result = checked(P.combine(left, op.sign, right))
      if (P.degree(result)>1) advanced = true
      if (!left.free && !right.free) {
        steps.push({ left:X.scalar(left.c[0]), op:op.sign, right:X.scalar(right.c[0]), value:X.scalar(result.c[0]) })
      }
    }
    return result
  }
  const left = expression()
  const relation = relations.has(peek()) ? list[i++].sign : null
  const right = relation ? expression() : null
  const inequalities = ['<','>','≤','≥']
  const choices = relation==='=' && peek()==='or' && list[0].sign==='?' && list[1].sign==='='
  const interval = inequalities.includes(relation) && inequalities.includes(peek())
  const next = choices || interval ? list[i++].sign : null
  const last = next ? expression() : null
  if (next || (!relation && left.free && (differentiated || list.some(t=>precedence.has(t.sign))))) advanced = true
  if (i !== list.length) {
    throw new Error(relations.has(peek()) ? 'Compare two sides at a time.' :
      'Check the spacing and parentheses. Join places with a hyphen, or put an operation between numbers.')
  }
  const print = join(list, 'print')
  const common = { ink:join(list, 'ink'), print: advanced ? print.replaceAll('?', 'x') : print,
    steps, relation, advanced, notes }
  if (choices) {
    const v = P.number(right), w = P.number(last)
    const solutions = (X.sub(v,w).size ? [v,w] : [v]).map(X.scalar)
    return { ...common, kind:'roots', choices:true, solutions }
  }
  if (interval) {
    const a=P.number(left), b=P.number(right), c=P.number(last)
    const first=compare(a,relation,b), second=compare(b,next,c)
    return { ...common, kind:'compare', truth:first && second, left:X.scalar(a), middle:X.scalar(b),
      right:X.scalar(c), first, second }
  }
  if (left.free || right?.free) {
    if (!relation && advanced && (differentiated || list.some(t=>precedence.has(t.sign)))) {
      return { ...common, kind:'polynomial', polynomial:left }
    }
    if (relation!=='=') throw new Error('Give the missing number an equality to solve, like ? + 3 = 5.')
    return { ...common, ...P.solve(left,right) }
  }
  if (!relation) return { ...common, kind:'value', value:X.scalar(left.c[0]) }
  const a = P.number(left), b = P.number(right)
  return { ...common, kind:'compare', truth:compare(a,relation,b), left:X.scalar(a), right:X.scalar(b) }
}
function compare(a,relation,b) {
  const delta = X.sub(a,b)
  const equality = relation==='=' || relation==='≠'
  if (!equality && (!X.real(a) || !X.real(b))) {
    throw new Error('A point off the real line has no left-to-right order. Compare distances with abs() or hu-za.')
  }
  const c = equality ? delta.size : X.sign(delta)
  return { '=': c===0, '≠': c!==0, '<': c<0, '>': c>0, '≤': c<=0, '≥': c>=0 }[relation]
}
export function answer(r, aru = false) {
  if (r.kind==='any') return aru ? 'za-ku' : 'Every number works'
  if (r.kind==='none') return aru ? 'ka' : 'No solution'
  if (r.kind==='compare') return r.truth ? (aru ? 'ga' : 'Yes') : (aru ? 'ka' : 'No')
  if (r.kind==='polynomial') return polynomial(r.polynomial, aru)
  if (r.kind==='roots') return (aru ? 'fa-za ge ' : 'x = ') +
    r.solutions.map(v => format(v,aru)).join(aru ? ' ya ' : ' or ')
  return (r.kind==='solve' ? (aru ? 'fa-za ge ' : r.advanced ? 'x = ' : '? = ') : '') + format(r.value,aru)
}

export function explainMath(r) {
  const notes = r.notes.slice()
  if (r.choices) {
    notes.push(r.solutions.length>1 ? 'Ya joins two proposed values for x. Substitute each one in the original equation to check it.' :
      'Both choices name the same value of x.')
  } else if (r.kind==='roots') {
    notes.push('Bring both sides together. ' + polynomial(r.polynomial) + ' = 0.',
      'The discriminant b² − 4ac is ' + ordinary(r.discriminant) + '. ' +
      (r.repeated ? 'The two choices of sign give the same root. It counts twice.' :
      'Use both signs in (−b ± √(b² − 4ac)) / (2a).'))
    for (const v of r.solutions) notes.push('Checked at x = ' + ordinary(v) + '. Both sides match exactly.')
  } else if (r.kind==='any') notes.push('The two sides agree for every value of x.')
  else if (r.kind==='none') notes.push('The unknowns cancel, leaving 0 = ' + ordinary(r.b) + '. No value works.')
  else if (r.kind==='solve') notes.push('Collect the x terms. (' + ordinary(r.a) + ') × x = ' + ordinary(r.b) +
    '. Divide by the coefficient of x. Substitution checks the result.')
  else if (r.kind==='compare' && r.middle) notes.push('Test the two comparisons separately. The first is ' +
    (r.first?'true':'false') + ' and the second is ' + (r.second?'true.':'false.'))
  else if (r.kind==='polynomial' && !notes.length) notes.push('Multiply out the groups and collect terms with the same power of x.')
  else if (r.kind==='compare') notes.push('The left side is ' + ordinary(r.left) + '. The right side is ' + ordinary(r.right) + '.')
  else if (r.kind==='value') {
    for (const s of r.steps.slice(-4)) {
      if (s.left instanceof Map || s.right instanceof Map) {
        notes.push('(' + ordinary(s.left) + ') ' + s.op + ' (' + ordinary(s.right) + ') = ' + ordinary(s.value) + '.')
      }
    }
    const z = X.exact(r.value)
    if (!X.real(z)) notes.push('The horizontal coordinate is ' + ordinary(X.re(z)) +
      '. The vertical coordinate is ' + ordinary(X.im(z)) + '.')
    if ([...z.keys()].some(k=>abs(k)>1n) && X.real(z)) {
      try { notes.push('To six decimal places, that’s about ' + X.rounded(z) + '.') } catch { /* Keep the exact answer. */ }
    }
  }
  return notes
}
export function reading(result) {
  let ink = result.ink, print = result.print
  if (result.kind === 'value' && (result.steps.length || result.advanced) && written(result.value) !== ink) {
    ink += ' ge ' + written(result.value)
    print += ' = ' + ordinary(result.value)
  } else if (!['value','compare'].includes(result.kind) && !result.choices) {
    print += '   →   ' + answer(result)
  }
  return { ink, print }
}
export function spoken(ink) {
  return ink.replaceAll('(', ' ha-bi ').replaceAll(')', ' ha-pi ').replaceAll(',', ' ru ').trim().replace(/\s+/g,' ')
}
