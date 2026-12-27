// A browser keeps a random driver ID. Never expose it in a standings response.
export function validRun(entry) {
  if (
    !entry ||
    typeof entry.name !== 'string' ||
    !/^[a-zA-Z0-9_]{2,12}$/.test(entry.name) ||
    typeof entry.id !== 'string' ||
    !/^[a-f0-9]{32}$/.test(entry.id)
  )
    return false
  const { score, meters, fares, cash, near, seconds } = entry
  if (![score, meters, fares, cash, near, seconds].every((n) => Number.isSafeInteger(n) && n >= 0))
    return false
  return (
    seconds <= 86400 &&
    meters >= 1 &&
    meters <= (165 / 3.6) * seconds &&
    fares * 150 <= meters &&
    cash >= 150 * fares &&
    cash <= 1012 * fares &&
    near <= Math.floor(meters / 8) + 1 &&
    score >= meters + cash + 40 * near &&
    score <= 8 * (meters + 1 + cash + 40 * near)
  )
}
export function rank(rows, { id, name, score }) {
  const previous = rows.findIndex((row) => row.id === id)
  if (previous >= 0 && rows[previous].score >= score)
    return { rows, rank: previous + 1, improved: false }
  const sorted = rows.filter((row) => row.id !== id)
  sorted.push({ id, name, score })
  sorted.sort((a, b) => b.score - a.score)
  const top = sorted.slice(0, 25)
  const rank = top.findIndex((row) => row.id === id) + 1
  return { rows: top, rank, improved: rank > 0 }
}

export function leaderboard(store) {
  const recent = new Map()
  return async function handler(req, res) {
    function reply(status, body) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(body))
    }
    const post = req.method === 'POST'
    if (!post && req.method !== 'GET') return reply(405, { error: 'Unsupported request.' })
    let run
    if (post) {
      if (req.headers['content-type']?.split(';')[0] !== 'application/json')
        return reply(415, { error: 'Expected JSON.' })
      try {
        let raw = ''
        if (req.body === undefined) {
          for await (const chunk of req) {
            raw += chunk
            if (raw.length > 1024) return reply(413, { error: 'Run too large.' })
          }
        }
        run = req.body ?? JSON.parse(raw)
        if (!validRun(run)) throw new Error()
      } catch {
        return reply(400, { error: 'Invalid run or driver name.' })
      }
      // Short per-instance cooldown to limit repeated writes from the same connection.
      const ip = req.headers['x-real-ip'] || req.socket.remoteAddress
      const now = Date.now()
      for (const [key, until] of recent) if (until < now) recent.delete(key)
      if (recent.has(ip)) return reply(429, { error: 'Wait a few seconds before posting again.' })
      recent.set(ip, now + 4000)
    }
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const { rows, etag } = await store.read()
        const result = post ? rank(rows, run) : { rows }
        if (result.improved && !(await store.write(result.rows, etag))) continue
        return reply(200, { ...result, rows: result.rows.map(({ name, score }) => ({ name, score })) })
      }
      reply(409, { error: 'Scores are changing quickly. Please retry.' })
    } catch (error) {
      console.error('Leaderboard unavailable', error.name)
      reply(503, { error: 'Standings unavailable. Please retry.' })
    }
  }
}
