// Coefficients in ascending powers of one indeterminate. Keep track of an
// unbound question even when it cancels, as in x − x = 0. at, int and sum
// consume their own variable. Their endpoints must be numbers.
import { Exact } from './exact.mjs'

export const Polynomial = (() => {
  const X = Exact, maxDegree = 24
  function make(c, free = true) {
    while (c.length > 1 && !c.at(-1).size) c.pop()
    if (c.length > maxDegree + 1) throw new Error('Use a polynomial of degree 24 or less.')
    return { c, free }
  }
  const constant = v => make([v], false)
  const variable = make([X.zero, X.one])
  const coeff = (p, k) => p.c[k] ?? X.zero
  const degree = p => p.c.length - 1
  const scale = (p, v) => make(p.c.map(x => X.mul(x, v)), p.free)
  const subtract = (a, b) => combine(a, '−', b)
  const add = (a, b) => combine(a, '+', b)
  function number(p) {
    if (p.free) throw new Error('Use a number here. Put the expression with x in the first slot of at, diff, int or sum.')
    return p.c[0]
  }
  function integer(v) {
    const q = X.scalar(v)
    if (q.d !== 1n) throw new Error('Use a whole number here, such as 0, −1 or 5.')
    return q.n
  }
  function multiply(a, b) {
    if (degree(a) + degree(b) > maxDegree) throw new Error('Use a polynomial of degree 24 or less.')
    const c = Array(degree(a) + degree(b) + 1).fill(X.zero)
    a.c.forEach((v, j) => {
      if (v.size) b.c.forEach((w, k) => { if (w.size) c[j + k] = X.add(c[j + k], X.mul(v, w)) })
    })
    return make(c, a.free || b.free)
  }
  function combine(a, op, b) {
    const free = a.free || b.free
    switch (op) {
      case '+': case '−': {
        const f = op === '+' ? X.add : X.sub
        return make(Array.from({ length: Math.max(a.c.length, b.c.length) },
          (_, j) => f(coeff(a, j), coeff(b, j))), free)
      }
      case '×': return multiply(a, b)
      case '÷':
        if (b.free) throw new Error('Put the missing number above the fraction bar. Try ? ÷ 3 = 2.')
        return make(a.c.map(v => X.div(v, b.c[0])), a.free)
      case '^': {
        const q = X.scalar(number(b))
        if (q.d !== 1n || q.n < -160n || q.n > 160n) {
          throw new Error('Use an integer exponent from −160 to 160. For a square root, use √ or ra-ri.')
        }
        let n = q.n
        if (!a.free) return constant(X.power(a.c[0], n))
        if (n < 0n) throw new Error('Use a nonnegative power of x. A negative power would put x below the fraction bar.')
        if (!degree(a)) return make([X.power(a.c[0], n)])
        if (n * BigInt(degree(a)) > BigInt(maxDegree)) throw new Error('Use a polynomial of degree 24 or less.')
        let v = make([X.one])
        while (n) {
          if (n % 2n) v = multiply(v, a)
          n /= 2n
          if (n) a = multiply(a, a)
        }
        return v
      }
      default: throw new Error('Choose an operation.')
    }
  }
  function evaluate(p, x) {
    let v = X.zero
    for (let j = degree(p); j >= 0; j--) v = X.add(X.mul(v, x), p.c[j])
    return v
  }
  function derivative(p) {
    const c = p.c.slice(1).map((a, j) => X.mul(a, X.of(j + 1)))
    const result = make(c.length ? c : [X.zero])
    result.free = degree(result) > 0
    return result
  }
  function primitive(p) {
    // The one extra degree is internal to definite integration.
    return { c: [X.zero, ...p.c.map((v, j) => X.div(v, X.of(j + 1)))], free: true }
  }
  function integral(p, a, b) {
    if (!X.real(a) || !X.real(b)) throw new Error('Use two real endpoints for a signed integral.')
    const F = primitive(p)
    return X.sub(evaluate(F, b), evaluate(F, a))
  }
  // Sum each power by forward differences. For N consecutive integers,
  // sum C(j,k) for j = 0..N−1 equals C(N,k+1). Only d+1 samples are
  // needed for a polynomial of degree d, even across a trillion terms.
  function sum(p, start, end) {
    const a = integer(start), n = integer(end) - a + 1n
    if (n <= 0n) return X.zero
    let row = Array.from({ length: Math.min(Number(n), p.c.length) }, (_, j) => evaluate(p, X.of(a + BigInt(j))))
    let total = X.zero, binomial = n
    for (let k = 1n; row.length; k++) {
      total = X.add(total, X.mul(row[0], X.of(binomial)))
      row = row.slice(1).map((v, j) => X.sub(v, row[j]))
      binomial = binomial * (n - k) / (k + 1n)
    }
    return total
  }
  function solve(left, right) {
    const p = subtract(left, right)
    if (degree(p) > 2) throw new Error('Solve a linear or quadratic equation. For higher powers, try diff, at, int or sum.')
    const c = p.c[0], b = coeff(p, 1), a = coeff(p, 2)
    if (!a.size) {
      const pair = { a: X.scalar(X.check(b)), b: X.scalar(X.check(X.neg(c))) }
      if (!b.size) return { kind: c.size ? 'none' : 'any', ...pair }
      const value = X.check(X.div(X.neg(c), b))
      if (evaluate(p, value).size) throw new Error('The answer did not pass substitution.')
      return { kind: 'solve', value: X.scalar(value), ...pair }
    }
    const discriminant = X.sub(X.sq(b), X.mul(X.of(4), X.mul(a, c)))
    const delta = X.root(discriminant), twice = X.mul(X.of(2), a)
    const solutions = (delta.size ? [delta, X.neg(delta)] : [delta]).map(d => {
      const value = X.check(X.div(X.sub(d, b), twice))
      if (evaluate(p, value).size) throw new Error('The answer did not pass substitution.')
      return X.scalar(value)
    })
    return { kind: 'roots', solutions, repeated: !delta.size, discriminant: X.scalar(discriminant), polynomial: p }
  }
  return { maxDegree, constant, variable, degree, number, scale, combine, evaluate, derivative,
    integral, primitive, sum, solve, add, subtract }
})()
