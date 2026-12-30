/**
 * Classifica o aparelho em 3 níveis de desempenho para decidir o quanto de
 * efeito (principalmente WebGL) vale a pena carregar.
 *
 *  - "high":   desktop/notebook decente  -> 3D completo
 *  - "medium": celular ou máquina modesta -> 3D leve (menos pixels, sem extras)
 *  - "low":    aparelho fraco, economia de dados, movimento reduzido ou sem
 *              GPU de verdade (renderização por software) -> nem baixa o 3D,
 *              mostra um pôster leve em SVG.
 */
export type PerfTier = "high" | "medium" | "low"

let cached: PerfTier | null = null

/** WebGL real? `failIfMajorPerformanceCaveat` recusa renderização por software (SwiftShader/LLVMpipe). */
function hasHardwareWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas")
    const attrs: WebGLContextAttributes = { failIfMajorPerformanceCaveat: true }
    const gl =
      (canvas.getContext("webgl2", attrs) as WebGLRenderingContext | null) ||
      (canvas.getContext("webgl", attrs) as WebGLRenderingContext | null)
    if (!gl) return false
    gl.getExtension("WEBGL_lose_context")?.loseContext()
    return true
  } catch {
    return false
  }
}

export function getPerfTier(): PerfTier {
  if (cached) return cached
  if (typeof window === "undefined" || typeof navigator === "undefined") return "low"
  if (window.__SONUS_PRERENDER__) return "low"

  const nav = navigator as Navigator & {
    deviceMemory?: number
    connection?: { saveData?: boolean; effectiveType?: string }
  }

  const hasDeviceMemory = typeof nav.deviceMemory === "number"
  const memory = hasDeviceMemory ? nav.deviceMemory! : 4
  const cores = nav.hardwareConcurrency || 4
  const effectiveType = nav.connection?.effectiveType ?? ""
  const saveData = !!nav.connection?.saveData || /(^|-)(2g|3g)$/.test(effectiveType)
  const reducedMotion = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent)
  const forcedLite = document.documentElement.classList.contains("reduced-perf")
  const isTrulyWeakMobile = isMobile && ((hasDeviceMemory && memory <= 2) || cores <= 2)

  let tier: PerfTier

  // Só cai para "low" quando realmente não há GPU de hardware, economia de dados,
  // movimento reduzido ou Android comprovadamente de entrada (<=2GB RAM ou <=2 cores).
  if (!hasHardwareWebGL() || saveData || reducedMotion || forcedLite || isTrulyWeakMobile) {
    tier = "low"
  } else if (isMobile || (hasDeviceMemory && memory < 4) || cores <= 4) {
    tier = "medium"
  } else {
    tier = "high"
  }

  cached = tier
  return tier
}
