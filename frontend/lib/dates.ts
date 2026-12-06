const p2 = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
export const parse = (s: string) => new Date(s + 'T00:00')
export const addDays = (s: string, n: number) => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const today = () => iso(new Date())
export const offset = (n: number) => addDays(today(), n)
export const diffDays = (a: string, b: string) => Math.round((+parse(a) - +parse(b)) / 864e5)
export const fmt = (s: string | null | undefined) =>
  s ? parse(s).toLocaleDateString('en', { month: 'short', day: 'numeric' }) : ''
