// Optional enhanced mode. Set VITE_AGENT_API_URL to YOUR serverless endpoint; the LLM key
// lives on that server and never in this bundle. Any problem falls back to the local engine.

const URL_ = import.meta.env.VITE_AGENT_API_URL as string | undefined

export const proxyEnabled = Boolean(URL_)

export async function askProxy(message: string, agent: string): Promise<string | null> {
  if (!URL_) return null
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4000)
  try {
    const res = await fetch(URL_, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, agent }),
      signal: controller.signal,
    })
    if (!res.ok) return null
    const data: unknown = await res.json()
    if (typeof data === 'object' && data !== null && 'text' in data) {
      const { text } = data as { text: unknown }
      if (typeof text === 'string' && text.length > 0 && text.length < 800) return text
    }
    return null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}
