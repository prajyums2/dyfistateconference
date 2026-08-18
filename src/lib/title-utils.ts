// Split a conference title into two display lines for hero headings, e.g.
// "DYFI 16th Kerala State Conference" -> ["DYFI 16th Kerala", "State Conference"].
export function splitTitle(title: string, lines = 2): string[] {
  const words = title.trim().split(/\s+/).filter(Boolean)
  if (words.length <= 1) return [title || "Conference"]
  const perLine = Math.ceil(words.length / lines)
  const out: string[] = []
  for (let i = 0; i < words.length; i += perLine) {
    out.push(words.slice(i, i + perLine).join(" "))
  }
  return out
}
