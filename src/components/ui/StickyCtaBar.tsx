import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { MessageCircle, Clock, ArrowRight } from "lucide-react"
import { logLead, getUserGeo } from "@/lib/analytics"

interface StickyCtaBarProps {
  buttonText?: string
  messageText?: string
  phoneNumber?: string
}

export function StickyCtaBar({
  buttonText = "Falar com Especialista",
  messageText = "Olá, gostaria de tirar dúvidas e solicitar um orçamento.",
  phoneNumber = "5546920013151" // Same as WhatsAppButton
}: StickyCtaBarProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [isFormActive, setIsFormActive] = useState(false)
  const [isOnline, setIsOnline] = useState(true)

  // Verifica horário comercial (08:00 as 18:00 BRT)
  useEffect(() => {
    const checkBusinessHours = () => {
      try {
        const formatter = new Intl.DateTimeFormat('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          hour: 'numeric',
          hour12: false
        })
        const currentHour = parseInt(formatter.format(new Date()), 10)
        
        // 8h as 17:59 (menor que 18)
        setIsOnline(currentHour >= 8 && currentHour < 18)
      } catch (e) {
        // Fallback in case Intl.DateTimeFormat fails
        setIsOnline(true)
      }
    }

    checkBusinessHours()
    const interval = setInterval(checkBusinessHours, 60000) // Re-check every minute
    return () => clearInterval(interval)
  }, [])

  // Show after scrolling 300px
  useEffect(() => {
    if (isVisible) document.body.classList.add("has-sticky-cta");
    else document.body.classList.remove("has-sticky-cta");
    return () => document.body.classList.remove("has-sticky-cta");
  }, [isVisible]);

  useEffect(() => {
    if (isFormActive) document.body.classList.add("form-in-view");
    else document.body.classList.remove("form-in-view");
    return () => document.body.classList.remove("form-in-view");
  }, [isFormActive]);

  useEffect(() => {
    const checkFormAndScroll = () => {
      const active = document.activeElement
      const isTyping =
        active instanceof HTMLElement &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.tagName === "SELECT")

      let formIntersecting = false
      const targets = document.querySelectorAll("form, #contato")
      for (const el of targets) {
        const rect = el.getBoundingClientRect()
        if (rect.width === 0 && rect.height === 0) continue
        if (rect.top < window.innerHeight - 60 && rect.bottom > 100) {
          formIntersecting = true
          break
        }
      }

      const formActive = isTyping || formIntersecting
      setIsFormActive(formActive)

      // Don't show if they are near the bottom of the page (to not overlap footer) or filling/viewing a form
      const isNearBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 500

      if (!formActive && window.scrollY > 300 && !isNearBottom) {
        setIsVisible(true)
      } else {
        setIsVisible(false)
      }
    }

    checkFormAndScroll()
    window.addEventListener("scroll", checkFormAndScroll, { passive: true })
    document.addEventListener("focusin", checkFormAndScroll)
    document.addEventListener("focusout", checkFormAndScroll)
    return () => {
      window.removeEventListener("scroll", checkFormAndScroll)
      document.removeEventListener("focusin", checkFormAndScroll)
      document.removeEventListener("focusout", checkFormAndScroll)
    }
  }, [])

  const handleWhatsApp = () => {
    (window as any).dataLayer = (window as any).dataLayer || [];
    (window as any).dataLayer.push({ 
      event: 'falar_especialista_sticky', 
      button_status: isOnline ? 'online' : 'offline'
    });

    const encodedMessage = encodeURIComponent(messageText)

    // Grava lead de WhatsApp no Firebase
    getUserGeo().then(geo => {
      logLead({
        type: 'whatsapp',
        source: window.location.pathname,
        city: geo.city,
        region: geo.region,
        country: geo.country,
        device: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
        timestamp: Date.now(),
        whatsappOrigin: 'sticky_cta'
      });
    });

    window.open(`https://wa.me/${phoneNumber}?text=${encodedMessage}`, '_blank')
  }

  return (
    <>
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="fixed bottom-0 left-0 right-0 z-40 md:bottom-6 md:left-1/2 md:-translate-x-1/2 md:right-auto md:w-auto px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:pb-0 pointer-events-none"
          >
            {/* Liquid Glass Container */}
          <div 
            className="relative mx-auto max-w-sm md:max-w-md p-2 rounded-[1.25rem] md:rounded-full flex flex-row items-center justify-between gap-2 pointer-events-auto overflow-hidden cursor-default transition-all duration-700"
            style={{
              boxShadow: "0 6px 6px rgba(0, 0, 0, 0.2), 0 0 20px rgba(0, 0, 0, 0.1)",
            }}
          >
            {/* Glass Layer 1: Distortion */}
            <div
              className="absolute inset-0 z-0 overflow-hidden rounded-[1.25rem] md:rounded-full"
              style={{
                backdropFilter: "blur(16px)",
                background: "linear-gradient(135deg, rgba(9,9,11,0.85) 0%, rgba(9,9,11,0.92) 100%)",
                borderTop: "1px solid rgba(255,255,255,0.15)",
                isolation: "isolate",
              }}
            />
            {/* Glass Layer 2: White tint */}
            <div
              className="absolute inset-0 z-[1] rounded-[1.25rem] md:rounded-full"
              style={{ background: "rgba(255, 255, 255, 0.12)" }}
            />
            {/* Glass Layer 3: Inner highlight/shadow */}
            <div
              className="absolute inset-0 z-[2] rounded-[1.25rem] md:rounded-full overflow-hidden"
              style={{
                boxShadow:
                  "inset 2px 2px 1px 0 rgba(255, 255, 255, 0.3), inset -1px -1px 1px 1px rgba(255, 255, 255, 0.15)",
              }}
            />
            {/* Subtle border glow */}
            <div className="absolute inset-0 z-[3] rounded-[1.25rem] md:rounded-full border border-white/20" />

            {/* Content (above glass layers) */}
            <div className="relative z-10 flex items-center gap-2 pl-2">
              <span className="relative flex h-2 w-2 md:h-3 md:w-3">
                <span className={`relative inline-flex rounded-full h-2 w-2 md:h-3 md:w-3 ${isOnline ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]'}`}></span>
              </span>
              <div className="flex flex-col">
                <span className="text-white text-[11px] md:text-xs font-semibold whitespace-nowrap">{isOnline ? 'Online' : 'Offline'}</span>
                <span className="text-white/60 text-[9px] md:text-[10px] flex items-center gap-1 whitespace-nowrap">
                  <Clock className="w-2.5 h-2.5 md:w-3 md:h-3" /> {isOnline ? '1 min' : 'Mensagem'}
                </span>
              </div>
            </div>

            <button
              onClick={handleWhatsApp}
              className={`relative z-10 w-auto group overflow-hidden rounded-xl md:rounded-full px-4 md:px-6 py-2.5 md:py-2.5 text-xs md:text-sm font-semibold text-white shadow-lg transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-1 md:gap-2 ${
                isOnline 
                  ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:shadow-emerald-500/25' 
                  : 'bg-gradient-to-r from-red-600 to-red-500 hover:shadow-red-500/25'
              }`}
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
              <MessageCircle className="w-4 h-4 relative z-10" />
              <span className="relative z-10">{isOnline ? buttonText : "Deixar Mensagem"}</span>
              <ArrowRight className="w-4 h-4 relative z-10 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  )
}
