// The arithmetic shared by the calculator, writing desk, and Math lesson.
// A key k represents √|k|, multiplied by i if k is negative. The coefficient
// is a reduced fraction. Zero has no terms. No rounding takes place here.
export const Exact = (() => {
  const maxPlaces = 160
  const limit = 5n ** BigInt(maxPlaces)
  const guard = limit ** 6n
  const abs = n => n < 0n ? -n : n
  const over = () => { throw new Error('This number needs more than 160 Aru places.') }
  const difficult = () => { throw new Error('Try fewer independent square roots in one calculation.') }
  function gcd(a, b) {
    a = abs(a)
    b = abs(b)
    while (b) [a, b] = [b, a % b]
    return a
  }
  function fraction(n, d = 1n) {
    if (!d) throw new Error('You can’t divide by zero. Choose a nonzero number of shares.')
    if (d < 0n) { n = -n; d = -d }
    const g = gcd(n, d)
    n /= g
    d /= g
    if (abs(n) >= guard || d >= guard) over()
    return { n, d }
  }
  const plus = (a,b) => fraction(a.n*b.d + b.n*a.d, a.d*b.d)
  const minus = a => ({ n: -a.n, d: a.d })
  const times = (a,b) => fraction(a.n*b.n, a.d*b.d)
  const q0 = fraction(0n)
  const zero = new Map()
  const at = (z,k) => z.get(k) ?? q0
  const unit = (k,q) => q.n ? new Map([[k,q]]) : zero
  const of = (n,d=1n) => unit(1n, fraction(BigInt(n),BigInt(d)))
  const one = of(1)
  const i = unit(-1n, fraction(1n))
  const real = z => [...z.keys()].every(k => k>0n)
  const rational = z => !z.size || z.size===1 && z.has(1n)
  const scalar = z => rational(z) ? at(z,1n) : z
  const exact = x => x instanceof Map ? x : unit(1n,x)
  function check(z) {
    for (const [k,q] of z) if (abs(q.n)>=limit || q.d>=limit || abs(k)>=limit) over()
    return z
  }
  function put(z,k,q) {
    if (z.has(k)) q = plus(z.get(k),q)
    if (q.n) z.set(k,q)
    else z.delete(k)
    if (z.size>32) difficult()
    return z
  }
  function add(a,b) {
    const z = new Map(a)
    for (const [k,q] of b) put(z,k,q)
    return z
  }
  const flip = (z,f) => new Map([...z].map(([k,q])=>[k,f(k) ? minus(q) : q]))
  const neg = a => flip(a,()=>true)
  const conj = a => flip(a,k=>k<0n)
  const sub = (a,b) => add(a,neg(b))
  const re = z => new Map([...z].filter(([k])=>k>0n))
  const im = z => new Map([...z].filter(([k])=>k<0n).map(([k,q])=>[-k,q]))
  function mul(a,b) {
    if (!a.size || !b.size) return zero
    if (rational(a) && rational(b)) return unit(1n,times(at(a,1n),at(b,1n)))
    const z = new Map()
    for (const [ka,qa] of a) for (const [kb,qb] of b) {
      // Square-free radicands let us take the shared factor outside.
      const shared = gcd(ka,kb)
      const key = (ka/shared) * (kb/shared)
      const scale = ka<0n && kb<0n ? -shared : shared
      if (abs(key)>=guard) difficult()
      put(z,key,fraction(qa.n*qb.n*scale,qa.d*qb.d))
    }
    return z
  }
  const sq = a => mul(a,a)
  const norm = a => mul(a,conj(a))
  function div(a,b) {
    if (!b.size) throw new Error('You can’t divide by zero. Choose a nonzero number of shares.')
    if (!a.size) return zero
    if (!real(b)) {
      a = mul(a,conj(b))
      b = norm(b)
    }
    // Remove one radical generator at a time by multiplying both sides
    // of the fraction by the same conjugate. All radicands are square-free.
    let budget = 32
    while (!rational(b)) {
      if (--budget<0) difficult()
      if (b.size===1) {
        const f = unit(b.keys().next().value,fraction(1n))
        a = mul(a,f)
        b = mul(b,f)
        break
      }
      const k = [...b.keys()].find(r=>r!==1n)
      const p = divisor(k)
      const f = flip(b,r=>r%p===0n)
      a = mul(a,f)
      b = mul(b,f)
    }
    const q = at(b,1n)
    return new Map([...a].map(([k,t])=>[k,fraction(t.n*q.d,t.d*q.n)]))
  }
  function power(a,n) {
    if (abs(n)>160n) throw new Error('Use an integer exponent from −160 to 160.')
    if (n===0n && !a.size) throw new Error('Zero to the zeroth power has no assigned value in this lesson.')
    let z = one
    if (n<0n) { a=div(one,a); n=-n }
    while (n) {
      if (n%2n) z = mul(z,a)
      n /= 2n
      if (n) a = sq(a)
    }
    return z
  }
  function isqrt(n) {
    if (n<0n) throw new Error('Use a nonnegative radicand here.')
    if (n<2n) return n
    let x = 1n << BigInt(Math.ceil(n.toString(2).length/2))
    for (;;) {
      const y = (x + n/x)/2n
      if (y>=x) return x
      x = y
    }
  }
  // Factor only small classroom radicands. Large perfect squares work too.
  const smallLimit = 1000000000n
  function divisor(n) {
    if (n%2n===0n) return 2n
    const cap = Math.min(31623, Math.floor(Math.sqrt(Number(n))))
    for (let k=3; k<=cap; k+=2) if (n%BigInt(k)===0n) return BigInt(k)
    if (n>smallLimit) difficult()
    return n
  }
  function splitSquare(n) {
    const root = isqrt(n)
    if (root*root===n) return [root,1n]
    if (n>smallLimit) {
      throw new Error('Use a perfect square, or a fraction whose top and bottom are each at most a billion, under the root.')
    }
    let factor=1n, rest=1n
    while (n>1n) {
      const p=divisor(n)
      n/=p
      if (n%p===0n) { factor*=p; n/=p }
      else rest*=p
    }
    return [factor,rest]
  }
  function rootReal(q) {
    if (!q.n) return zero
    const [a,u] = splitSquare(abs(q.n)), [b,v] = splitSquare(q.d)
    return unit((q.n<0n ? -1n : 1n)*u*v, fraction(a,b*v))
  }
  function root(z) {
    if (rational(z)) return rootReal(at(z,1n))
    const n = norm(z)
    const r = rational(n) ? rootReal(at(n,1n)) : null
    if (r && rational(r) && rational(re(z)) && rational(im(z))) {
      const a = rootReal(at(div(add(r,re(z)),of(2)),1n))
      const b = rootReal(at(div(sub(r,re(z)),of(2)),1n))
      return add(a,mul(at(im(z),1n).n<0n ? neg(i) : i,b))
    }
    throw new Error('This square root needs nested radicals. Try √(−2), √(3 + 4i) or a rational number.')
  }
  // Enclose a real sum in rational bounds. Only report an order if certified.
  function bounds(z, places) {
    const scale=10n**BigInt(places)
    let low=q0, high=q0
    for (const [k,q] of z) {
      if (k<0n) throw new Error('A complex number off the real line has no left-to-right order. Compare magnitudes with abs().')
      const r=isqrt(k*scale*scale)
      const s=k===1n ? r : r+1n
      low = plus(low,times(q,fraction(q.n<0n?s:r,scale)))
      high = plus(high,times(q,fraction(q.n<0n?r:s,scale)))
    }
    return [low,high]
  }
  function sign(z) {
    if (!z.size) return 0
    for (const places of [6,24,80,240]) {
      const [a,b] = bounds(z,places)
      if (a.n>=0n) return 1
      if (b.n<=0n) return -1
    }
    throw new Error('The values are too close to order at this precision.')
  }
  function magnitude(z) {
    if (real(z)) return sign(z)<0 ? neg(z) : z
    const n = norm(z)
    if (!rational(n)) throw new Error('This length needs a nested radical. Try norm() for the squared length.')
    return rootReal(at(n,1n))
  }
  // For a drawing only. Exact answers and tests never consume the projection.
  function approx(z) {
    if (!real(z)) throw new Error('Use the real or imaginary coordinate of the point.')
    let y=0
    for(const [k,q] of z) y+=Number(q.n)/Number(q.d)*Math.sqrt(Number(k))
    return y
  }
  function rounded(z,places=6) {
    if (places<0 || places>18 || !Number.isInteger(places)) throw new Error('Choose from zero to eighteen decimal places.')
    const scale=10n**BigInt(places)
    function sample(q) {
      const n=(2n*abs(q.n)*scale+q.d)/(2n*q.d)
      return q.n<0n?-n:n
    }
    for (const extra of [6,24,80,220]) {
      const [a,b] = bounds(z,places+extra)
      const n=sample(a)
      if (n!==sample(b)) continue
      const value=String(abs(n)).padStart(places+1,'0')
      return (n<0n?'−':'')+(places?value.slice(0,-places)+'.'+value.slice(-places):value)
    }
    throw new Error('Can’t certify the last decimal here.')
  }
  return {fraction,zero,one,i,of,add,sub,mul,div,sq,neg,conj,re,im,norm,power,
    real,rational,scalar,exact,check,root,magnitude,sign,approx,rounded,maxPlaces}
})()
