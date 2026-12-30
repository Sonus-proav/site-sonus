import { useEffect } from "react";

/**
 * Hook que detecta hardware de baixa performance e adiciona a classe 'reduced-perf' ao <html>.
 * 
 * Critérios de detecção:
 * - CPU com 4 ou menos cores (navigator.hardwareConcurrency)
 * - RAM menor que 4GB (navigator.deviceMemory)
 * - Preferência do sistema por menos movimento (prefers-reduced-motion)
 * - Navegador não-Chromium (Firefox/Safari renderizam backdrop-blur via CPU)
 * 
 * Quando ativado, as regras CSS em index.css desabilitam efeitos pesados automaticamente.
 */
export function useReducedPerformance() {
  useEffect(() => {
    const html = document.documentElement;
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    if (isMobile) {
      html.classList.add("mobile-device");
    }

    // Só ativa o modo leve se o usuário pediu explicitamente menos movimento no sistema operacional.
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      html.classList.add("reduced-perf");
    }
  }, []);
}
