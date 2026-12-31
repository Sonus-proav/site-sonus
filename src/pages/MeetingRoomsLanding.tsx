import { trackFormStart, trackPageIntent, trackWhatsAppClick, trackLeadConversion } from "@/lib/metaPixel";
import { useState, useEffect, useRef } from "react"
import { logLead, getUserGeo } from "@/lib/analytics"
import { sendLeadEmail } from "@/lib/emailService"
import { Helmet } from "react-helmet-async"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { FormTurnstile } from "@/components/ui/FormTurnstile"
import { FadeIn } from "@/components/ui/FadeIn"
import { Reveal } from "@/components/ui/Reveal"
import { Magnetic } from "@/components/ui/Magnetic"
import { SpotlightCard } from "@/components/ui/SpotlightCard"
import { 
  Video, Mic, Cast, PhoneCall, Users, PhoneOff, MicOff, CheckCircle2, 
  Camera, Wifi, Target, ShieldCheck, 
  Settings, ChevronRight, ArrowRight
} from "lucide-react"
import { SEO } from "@/components/SEO"
import { ORG_ID, SITE_URL, SONUS_ORGANIZATION, buildBreadcrumb, buildGraph } from "@/lib/schema"
import { lazy, Suspense } from "react"
import { Navbar } from "@/components/layout/Navbar"
const LPFooter = lazy(() => import("@/components/layout/LPFooter").then(m => ({ default: m.LPFooter })))
import { TestimonialSection, CORPORATE_TESTIMONIALS } from "@/components/ui/TestimonialSection"
const StickyCtaBar = lazy(() => import("@/components/ui/StickyCtaBar").then(m => ({ default: m.StickyCtaBar })))
const WarrantyBanner = lazy(() => import("@/components/layout/WarrantyBanner").then(m => ({ default: m.WarrantyBanner })))
const WhatsAppButton = lazy(() => import("@/components/layout/WhatsAppButton").then(m => ({ default: m.WhatsAppButton })))
const AeoFaq = lazy(() => import("@/components/ui/AeoFaq").then(m => ({ default: m.AeoFaq })))
import { useLocation } from "react-router-dom"

export function MeetingRoomsLanding() {
  const location = useLocation()
  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0)
  }, [location.pathname, location.hash])
  const [activeTab, setActiveTab] = useState("Captação de Voz")
  const [callState, setCallState] = useState<"idle" | "ringing" | "connected">("idle")
  const [callTimer, setCallTimer] = useState(0)
  const [micMuted, setMicMuted] = useState(false)
  const [activeSpeaker, setActiveSpeaker] = useState(0)
  const [cameraState, setCameraState] = useState({ liveCam: 2, movingCam: null as number | null })
  const [activeStep, setActiveStep] = useState(0)

  useEffect(() => {
    const stepInterval = setInterval(() => {
      setActiveStep(prev => (prev + 1) % 4)
    }, 3000)
    return () => clearInterval(stepInterval)
  }, [])

  const [formData, setFormData] = useState({ name: "", phone: "", email: "", message: "", honeypot: "" })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [, setTurnstileToken] = useState("")
  const [submitError, setSubmitError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (formData.honeypot) return
    setIsSubmitting(true)
    setSubmitError("")

    let utms = null;
    try {
      const stored = localStorage.getItem('sonus_utms');
      if (stored) utms = JSON.parse(stored);
    } catch(err) {}

    const emailPromise = sendLeadEmail({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      message: formData.message,
      source: "Landing Page Salas de Reunião",
      utms,
    })

    const firestorePromise = getUserGeo().then((geo) =>
      logLead({
        type: 'form',
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        source: 'Landing Page Salas de Reunião',
        city: geo.city || 'Desconhecida',
        region: geo.region || 'Desconhecida',
        country: geo.country || 'BR',
        device: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
        timestamp: Date.now(),
        utms
      })
    )

    await Promise.race([
      Promise.allSettled([emailPromise, firestorePromise]),
      new Promise<void>((resolve) => setTimeout(resolve, 2500)),
    ]);

    ;(window as any).dataLayer = (window as any).dataLayer || [];
    trackLeadConversion('form_salas', 500, 'BRL')
    window.location.href = '/obrigado';
  }

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>
    if (callState === "connected") {
      interval = setInterval(() => setCallTimer(p => p + 1), 1000)
    } else {
      setCallTimer(0)
    }
    return () => clearInterval(interval)
  }, [callState])

  const activeSpeakerRef = useRef(0);
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    let mounted = true;
    const clearAllTimeouts = () => { timeoutsRef.current.forEach(clearTimeout); timeoutsRef.current = []; };

    const runLoop = () => {
      if (!mounted) return;
      let nextSpeaker = Math.floor(Math.random() * 4);
      while (nextSpeaker === activeSpeakerRef.current) { nextSpeaker = Math.floor(Math.random() * 4); }
      
      activeSpeakerRef.current = nextSpeaker;
      setActiveSpeaker(nextSpeaker);
      const targetCam = (nextSpeaker === 0 || nextSpeaker === 1) ? 3 : 1;
      
      setCameraState({ liveCam: 2, movingCam: targetCam });
      
      const moveTimeout = setTimeout(() => {
        if (mounted) setCameraState({ liveCam: targetCam, movingCam: null });
      }, 1800);
      timeoutsRef.current.push(moveTimeout);

      const loopTimeout = setTimeout(runLoop, 6000);
      timeoutsRef.current.push(loopTimeout);
    };

    const initialTimeout = setTimeout(runLoop, 3000);
    timeoutsRef.current.push(initialTimeout);

    return () => { mounted = false; clearAllTimeouts(); };
  }, [])

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0')
    const s = (seconds % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  const handleWhatsApp = () => {
    (window as any).dataLayer = (window as any).dataLayer || [];
    trackWhatsAppClick('whatsapp_hero', 'meetingroomslanding')

    getUserGeo().then(geo => {
      logLead({
        type: 'whatsapp',
        source: window.location.pathname,
        city: geo.city,
        region: geo.region,
        country: geo.country,
        device: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
        timestamp: Date.now(),
        whatsappOrigin: 'lp_salas_reuniao'
      });
    });

    const text = `Olá! Gostaria de falar com o especialista em Salas de Reunião Corporativas.`
    window.open(`https://wa.me/5546920013151?text=${encodeURIComponent(text)}`, "_blank")
  }

  const salasSchema = buildGraph(
    {
      "@type": "Service",
      "@id": `${SITE_URL}/salas-reuniao#service`,
      "url": `${SITE_URL}/salas-reuniao`,
      "serviceType": "Automação de Salas de Reunião Corporativas",
      "provider": { "@id": ORG_ID },
      "areaServed": SONUS_ORGANIZATION.areaServed,
      "description": "Empresa que projeta e instala salas de reunião corporativas, videoconferência de alta performance e sonorização integrada com Q-SYS, Zoom, Microsoft Teams e Google Meet."
    },
    buildBreadcrumb([
      { name: "Início", path: "/" },
      { name: "Soluções", path: "/solucoes" },
      { name: "Salas de Reunião", path: "/salas-reuniao" },
    ])
  );

  return (
    <div className="dark min-h-screen bg-[#050505] text-white selection:bg-emerald-500/30 font-sans">
      <Helmet>
        <link rel="preload" href="/soundwave-bg.webp" as="image" fetchPriority="high" />
      </Helmet>
      <SEO schema={salasSchema} 
        title="Videoconferência e Automação para Diretorias | Sonus Pro AV" 
        description="Padronize suas salas de reunião corporativas. Integração nativa de áudio, vídeo e controle projetada para iniciar reuniões no horário previsto." 
        image="/salas-corporativas.webp"
        url="https://sonusproaudio.com.br/salas-reuniao"
      />

      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute inset-0 bg-[#050505]" />
        <img fetchPriority="high" decoding="async" src="/soundwave-bg.webp" className="absolute inset-0 w-full h-full object-cover opacity-20" alt="" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/90 via-transparent to-[#050505]/90" />
      </div>

      <Navbar />

      {/* ══════════════════════════════════════════════ */}
      {/* HERO — Split Screen Layout                     */}
      {/* ══════════════════════════════════════════════ */}
      <section className="relative pt-32 pb-16 md:pt-40 md:pb-24 px-4 lg:px-12 z-10 min-h-[90vh] flex flex-col justify-center">
        <div className="max-w-[1400px] mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          
          {/* Left: Copy & CTA */}
          <div className="space-y-8 max-w-2xl">
            <FadeIn>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span className="text-xs md:text-sm font-semibold tracking-wider text-emerald-300 uppercase">O Padrão Ouro Corporativo</span>
              </div>
            </FadeIn>

            <Reveal>
              <h1 className="text-5xl sm:text-[3rem] md:text-[4rem] lg:text-[4.5rem] font-black tracking-tighter leading-[1] md:leading-[0.9]">
                Videoconferência e Automação <br className="hidden md:block" />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
                  para Diretorias.
                </span>
              </h1>
            </Reveal>

            <FadeIn delay={0.2}>
              <p className="text-lg md:text-2xl text-zinc-400 font-light leading-relaxed">
                Padronize suas salas de reunião corporativas. Integração nativa de áudio, vídeo e controle projetada para iniciar reuniões no horário previsto, reduzindo a zero a dependência de suporte técnico em tempo real.
              </p>
            </FadeIn>

            <FadeIn delay={0.4} className="flex flex-col sm:flex-row gap-4 pt-4 w-full sm:w-auto">
              <div className="w-full sm:w-auto">
                <Magnetic>
                  <Button onClick={() => {
                    (window as any).dataLayer = (window as any).dataLayer || [];
                    (window as any).dataLayer.push({ event: 'intent_to_convert_corporativo', source: 'hero' });
                    trackPageIntent('Intent_Corporativo')
                    document.getElementById('contato')?.scrollIntoView({ behavior: 'smooth' });
                  }} size="lg" className="w-full h-14 px-8 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-lg font-bold shadow-[0_0_30px_rgba(16,185,129,0.3)] transition-all hover:scale-105">
                    Projetar Minha Sala
                  </Button>
                </Magnetic>
              </div>
              <Button onClick={handleWhatsApp} variant="outline" size="lg" className="w-fit sm:w-auto h-14 px-8 rounded-full bg-white/5 border-white/10 hover:bg-white/10 text-white text-lg transition-all">
                Falar no WhatsApp <ChevronRight className="ml-2 w-4 h-4" />
              </Button>
            </FadeIn>
          </div>

          {/* Right: Interactive 3D Mockup */}
          <FadeIn delay={0.6} direction="left" className="relative w-full">
            <div className="w-full bg-zinc-900 rounded-[2.5rem] p-1.5 md:p-3 shadow-2xl border border-white/10 relative transform-gpu hover:scale-[1.02] transition-transform duration-700">
              
              {/* Fake Bezel */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-b-xl z-30 flex items-center justify-center gap-2 border-b border-x border-white/5">
                <div className="w-2 h-2 rounded-full bg-emerald-500/50" />
              </div>

              {/* Screen Content */}
              <div className="w-full aspect-auto min-h-[400px] sm:min-h-0 sm:aspect-[4/3] md:aspect-[16/10] bg-[#0a0a0a] rounded-[2rem] overflow-hidden relative flex flex-col z-20">
                
                {/* Status Bar */}
                <div className="h-10 bg-black/40 flex items-center justify-between px-6 border-b border-white/5 shrink-0">
                  <span className="text-[10px] font-bold tracking-widest text-zinc-500 uppercase">REUNIÃO 1</span>
                  <div className="flex items-center gap-3 text-zinc-400">
                    <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-xs font-mono font-medium">10:00 AM</span>
                  </div>
                </div>

                {/* Main Interactive Dashboard */}
                <div className="flex-1 flex flex-col md:flex-row p-4 gap-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-900 to-black">
                  
                  {/* Sidebar Nav */}
                  <div className="w-full md:w-16 flex flex-row md:flex-col gap-2 shrink-0">
                    {[
                      { icon: <Mic className="w-5 h-5" />, label: "Captação de Voz" },
                      { icon: <Video className="w-5 h-5" />, label: "Videoconferência" },
                      { icon: <Camera className="w-5 h-5" />, label: "Câmeras Automáticas" },
                      { icon: <Cast className="w-5 h-5" />, label: "Apresentação sem Fio" },
                    ].map((item, i) => (
                      <button key={i} onClick={() => setActiveTab(item.label)} title={item.label} className={`flex items-center justify-center p-3 rounded-xl transition-all h-12 w-12 ${activeTab === item.label ? 'bg-emerald-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.5)]' : 'bg-white/5 text-zinc-500 hover:bg-white/10 hover:text-white'}`}>
                        {item.icon}
                      </button>
                    ))}
                  </div>

                  {/* Dynamic Content */}
                  {activeTab === "Videoconferência" ? (
                    <div className="flex-1 flex flex-col items-center justify-center animate-in fade-in duration-300">
                      {callState === "idle" ? (
                        <div className="text-center">
                          <button onClick={() => { setCallState("ringing"); setTimeout(() => setCallState("connected"), 2000) }} className="w-20 h-20 mx-auto rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(16,185,129,0.3)] transition-all">
                            <Video className="w-8 h-8 text-white" />
                          </button>
                          <h2 className="text-xl font-bold mb-2">Reunião de Diretoria</h2>
                          <p className="text-zinc-400 text-xs">Toque para ingressar na chamada Teams.</p>
                        </div>
                      ) : callState === "ringing" ? (
                        <div className="text-center animate-pulse">
                          <PhoneCall className="w-12 h-12 text-emerald-400 mx-auto mb-4 animate-bounce" />
                          <h2 className="text-xl font-bold mb-2">Conectando...</h2>
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col bg-black rounded-2xl overflow-hidden border border-white/10">
                          <div className="flex-1 relative flex items-center justify-center">
                            <img src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?q=80&w=1000&auto=format&fit=crop" className="absolute inset-0 w-full h-full object-cover opacity-40 grayscale" alt="Chamada" />
                            <div className="relative z-10 bg-black/60 px-4 py-2 rounded-full border border-white/10 flex items-center gap-3">
                              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                              <span className="font-mono text-sm tracking-wider">{formatTime(callTimer)}</span>
                            </div>
                          </div>
                          <div className="h-16 bg-zinc-900 border-t border-white/10 flex items-center justify-center gap-4">
                            <button onClick={() => setMicMuted(!micMuted)} className={`w-10 h-10 rounded-full flex items-center justify-center ${micMuted ? 'bg-red-500 text-white' : 'bg-white/10'}`}>
                              {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                            </button>
                            <button onClick={() => setCallState("idle")} className="w-12 h-12 rounded-full bg-red-600 flex items-center justify-center text-white">
                              <PhoneOff className="w-6 h-6" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : activeTab === "Captação de Voz" ? (
                    <div className="flex-1 flex flex-col bg-black/40 border border-white/5 rounded-2xl p-4 relative overflow-hidden animate-in fade-in">
                      <div className="absolute top-4 left-4 flex items-center gap-2 z-20">
                        <Target className="w-4 h-4 text-emerald-400" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Rastreamento IA Ativo</span>
                      </div>
                      
                      {/* Câmeras Status */}
                      <div className="flex flex-col gap-4 mt-8 z-20">
                        {[1, 2, 3].map(camId => {
                          const isLive = cameraState.liveCam === camId;
                          const isMoving = cameraState.movingCam === camId;
                          return (
                            <div key={camId} className="flex items-center gap-3 relative">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center border-2 transition-all ${isLive ? 'border-red-500 bg-red-500/20 scale-110 shadow-[0_0_15px_rgba(239,68,68,0.5)]' : isMoving ? 'border-yellow-500 bg-yellow-500/20' : 'border-white/10 bg-black'}`}>
                                <Camera className={`w-4 h-4 ${isLive ? 'text-red-400' : isMoving ? 'text-yellow-400' : 'text-zinc-600'}`} />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-[9px] font-bold uppercase text-zinc-400">Cam {camId} {camId===2?'(Geral)':'(PTZ)'}</span>
                                <span className={`text-[8px] font-bold ${isLive?'text-red-500':isMoving?'text-yellow-500':'text-zinc-600'}`}>{isLive?'NO AR':isMoving?'MOVENDO':'STANDBY'}</span>
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      {/* Lóbulos e rastreio foram movidos para dentro da div da mesa para herdar coordenadas exatas */}

                      {/* Mesa e Lóbulos */}
                      <div className="relative mt-8 mb-8 mx-auto w-48 h-48 md:absolute md:right-4 md:bottom-8 md:top-16 md:w-64 md:h-auto md:mt-0 md:mb-0 md:mx-0 border-2 border-white/10 rounded-[3rem] flex items-center justify-center z-10 shrink-0">
                        {/* Radar da Câmera PTZ */}
                        <div 
                          className="absolute w-[55%] md:w-[60%] border-t-2 border-dashed border-emerald-400 opacity-90 z-10 origin-left transition-all duration-700 ease-in-out"
                          style={{
                            top: "50%",
                            left: "50%",
                            filter: "drop-shadow(0 0 8px rgba(52,211,153,1))",
                            transform: activeSpeaker === 0 ? "rotate(-120deg)" : 
                                       activeSpeaker === 1 ? "rotate(-60deg)" : 
                                       activeSpeaker === 2 ? "rotate(120deg)" : 
                                       "rotate(60deg)"
                          }}
                        />

                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 border border-emerald-500/30 rounded-md bg-emerald-500/10 flex items-center justify-center z-20">
                          <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(52,211,153,1)]" />
                        </div>
                        {[
                          { id: 0, pos: "-top-5 left-1/4" },
                          { id: 1, pos: "-top-5 right-1/4" },
                          { id: 2, pos: "-bottom-5 left-1/4" },
                          { id: 3, pos: "-bottom-5 right-1/4" },
                        ].map(speaker => (
                          <div key={speaker.id} className={`absolute ${speaker.pos} flex flex-col items-center transition-all z-20`}>
                            <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-500 ${activeSpeaker === speaker.id ? 'border-emerald-400 bg-emerald-400/20 scale-110 shadow-[0_0_15px_rgba(52,211,153,0.5)]' : 'border-white/10 bg-black'}`}>
                              <Users className={`w-4 h-4 transition-colors ${activeSpeaker === speaker.id ? 'text-emerald-400' : 'text-zinc-600'}`} />
                            </div>
                            {activeSpeaker === speaker.id && <div className="absolute -z-10 w-16 h-16 border border-emerald-500/40 rounded-full animate-ping opacity-50" />}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center animate-in fade-in p-6">
                      <div className="w-20 h-20 bg-zinc-800 rounded-2xl flex items-center justify-center mb-6">
                        <Target className="w-8 h-8 text-emerald-400" />
                      </div>
                      <h3 className="text-lg font-bold mb-2">Simulação de {activeTab}</h3>
                      <p className="text-xs text-zinc-400">Recursos de automação interativa via Q-SYS executados perfeitamente pelo core processador, integrando vídeo, áudio e controle nativamente.</p>
                    </div>
                  )}
                </div>
                
                {/* Reflexo */}
                <div className="absolute top-0 left-0 w-full h-[40%] bg-gradient-to-b from-white/[0.04] to-transparent pointer-events-none" />
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      <div className="relative z-10 border-t border-white/5 bg-black/50 py-6">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap justify-center gap-8 md:gap-16 opacity-50">
          <img src="/zoom-logo.png" alt="Zoom" className="h-6 object-contain brightness-0 invert" />
          <span className="font-bold tracking-tight text-xl">Microsoft Teams</span>
          <img src="/google-meet-logo.png" alt="Google Meet" className="h-6 object-contain brightness-0 invert" />
          <img src="/shure-logo.png" alt="Shure" className="h-6 object-contain brightness-0 invert" />
        </div>
      </div>

      {/* ══════════════════════════════════════════════ */}
      {/* SOCIAL PROOF — CHAT HOLOGRÁFICO (Simulação)    */}
      {/* ══════════════════════════════════════════════ */}
      <section className="py-24 px-4 bg-[#0a0a0a] relative border-b border-white/5">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4 text-white">Do Caos à Clareza.</h2>
            <p className="text-zinc-400 text-lg">A evolução real de quem parou de usar gambiarras.</p>
          </div>

          <div className="bg-zinc-950 border border-white/10 rounded-3xl p-4 md:p-8 space-y-6 shadow-2xl relative overflow-hidden">
            {/* O Passado */}
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-900 flex items-center justify-center font-bold shrink-0">DC</div>
              <div className="flex flex-col items-start max-w-[85%]">
                <span className="text-xs text-zinc-500 font-medium mb-1">Diretor Comercial • 10:14 AM</span>
                <div className="bg-zinc-900 border border-white/5 rounded-2xl rounded-tl-none p-4 text-sm text-zinc-300 shadow-lg">
                  Pessoal, já estamos 15 min na reunião com a filial de SP e o áudio da mesa não funciona. Alguém da TI pode vir na Boardroom? O cabo HDMI parece que quebrou.
                </div>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-orange-900 flex items-center justify-center font-bold shrink-0">TI</div>
              <div className="flex flex-col items-start max-w-[85%]">
                <span className="text-xs text-zinc-500 font-medium mb-1">Suporte TI • 10:17 AM</span>
                <div className="bg-zinc-900 border border-white/5 rounded-2xl rounded-tl-none p-4 text-sm text-zinc-300 shadow-lg">
                  Estou descendo. Aquela matriz antiga travou de novo, vou reiniciar o rack. Pede pra eles aguardarem 5 min.
                </div>
              </div>
            </div>

            <div className="py-6 flex items-center justify-center gap-4">
              <div className="h-px bg-white/10 flex-1" />
              <span className="text-[10px] uppercase tracking-widest text-emerald-500 font-bold px-4 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">6 Meses Depois - Padrão Sonus Aplicado</span>
              <div className="h-px bg-white/10 flex-1" />
            </div>

            {/* O Presente */}
            <div className="flex gap-4 justify-end">
              <div className="flex flex-col items-end max-w-[85%]">
                <span className="text-xs text-zinc-500 font-medium mb-1">CEO • 09:05 AM</span>
                <div className="bg-emerald-900/40 border border-emerald-500/30 rounded-2xl rounded-tr-none p-4 text-sm text-emerald-100 shadow-lg">
                  Reunião de hoje foi perfeita. Apertei um botão na tela, a luz baixou e o Teams conectou. O áudio estava cristalino para quem estava remoto. Ótimo trabalho com a reforma da sala.
                </div>
              </div>
              <div className="w-10 h-10 rounded-full bg-emerald-700 flex items-center justify-center font-bold shrink-0">CE</div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════ */}
      {/* BENTO GRID OF BENEFITS                        */}
      {/* ══════════════════════════════════════════════ */}
      <section className="py-24 px-4 z-10 relative">
        <div className="max-w-6xl mx-auto">
          <FadeIn className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-6 text-white leading-tight">
              A Diferença da Instalação Premium
            </h2>
            <p className="text-lg text-zinc-400 max-w-2xl mx-auto">
              Nós não vendemos caixas. Nós entregamos um ecossistema.
            </p>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FadeIn className="md:col-span-2">
              <SpotlightCard className="h-full rounded-3xl p-8 border border-white/10 bg-zinc-950/80">
                <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-6 text-blue-400">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">Arquitetura BYOD e Integração Nativa</h3>
                <p className="text-zinc-400 leading-relaxed text-lg">
                  Compatibilidade direta com Microsoft Teams, Zoom e Google Meet. O usuário conecta seu próprio dispositivo e o sistema assume imediatamente as câmeras e microfones da sala.
                </p>
              </SpotlightCard>
            </FadeIn>

            <FadeIn delay={0.1}>
              <SpotlightCard className="h-full rounded-3xl p-8 border border-white/10 bg-zinc-950/80">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-6 text-purple-400">
                  <Settings className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Captação de Voz Invisível</h3>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  A voz de todos os participantes é captada com clareza de qualquer ponto da sala, sem cabos na mesa e sem eco durante a chamada.
                </p>
              </SpotlightCard>
            </FadeIn>

            <FadeIn delay={0.2} className="md:col-span-3 h-full">
              <SpotlightCard className="h-full rounded-3xl p-8 md:p-10 border border-white/10 bg-zinc-950/80">
                <div className="flex flex-col md:flex-row items-center justify-between gap-8 h-full">
                  <div className="w-full md:w-1/2">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6 text-emerald-400">
                      <Mic className="w-7 h-7" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-4">Controle Centralizado na Mesa</h3>
                    <p className="text-zinc-400 leading-relaxed text-lg">
                      Painéis touch screen personalizados para a sua empresa. Em uma única tela, você controla a chamada de vídeo, o volume da sala, as cortinas e a iluminação.
                    </p>
                  </div>
                  <div className="w-full md:w-1/2 bg-black rounded-2xl p-4 border border-white/5 relative overflow-hidden h-64 md:h-72">
                    <img src="/ease-focus-sim.webp" className="w-full h-full object-cover rounded-xl opacity-80" alt="Simulação acústica 3D da sala de reunião" />
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="bg-emerald-500/20 text-emerald-400 font-mono text-xs md:text-sm px-4 py-2 border border-emerald-500/30 rounded backdrop-blur shadow-xl">Simulação Acústica 3D Validada</span>
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════ */}
      {/* TIMELINE - 4 PASSOS                           */}
      {/* ══════════════════════════════════════════════ */}
      <section className="relative py-24 px-4 bg-[#030303] border-t border-white/5">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-black tracking-tight mb-4 text-white">
              Do Zero à Primeira Chamada em <span className="text-emerald-500">4 Passos</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 relative mt-12">
            <div className="hidden md:block absolute top-10 left-[12%] right-[12%] h-0.5 bg-white/5 rounded-full overflow-hidden">
               <div className="absolute top-0 h-full w-1/4 bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,1)] transition-all duration-1000 ease-in-out" style={{ left: `${(activeStep / 3) * 100}%`, transform: 'translateX(-50%)' }} />
            </div>
            
            {[
              { step: "01", title: "Consultoria", desc: "Mapeamento dos desafios de TI." },
              { step: "02", title: "Projeto", desc: "Arquitetura e acústica em 3D." },
              { step: "03", title: "Instalação", desc: "Implantação sem downtime." },
              { step: "04", title: "SLA", desc: "Suporte e monitoramento 24/7." }
            ].map((item, i) => (
              <div key={i} className={`relative z-10 p-4 md:p-6 rounded-3xl text-center transition-all duration-700 flex flex-col items-center justify-start ${activeStep === i ? 'bg-zinc-900 border border-emerald-500/30 shadow-[0_0_40px_rgba(16,185,129,0.15)] -translate-y-2' : 'bg-transparent border-transparent'}`}>
                <div className="relative w-14 h-14 md:w-16 md:h-16 mb-4 md:mb-6 shrink-0">
                  <div className={`relative w-full h-full rounded-full flex items-center justify-center text-xl md:text-2xl font-black transition-all ${activeStep === i ? 'bg-emerald-500 text-white shadow-[0_0_30px_rgba(16,185,129,0.5)]' : 'bg-black border border-white/10 text-zinc-600'}`}>
                    {item.step}
                  </div>
                </div>
                <h3 className={`text-lg md:text-xl font-bold mb-2 ${activeStep === i ? 'text-white' : 'text-zinc-500'}`}>{item.title}</h3>
                <p className={`text-xs md:text-sm font-medium px-2 ${activeStep === i ? 'text-zinc-300' : 'text-zinc-600'}`}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 py-20 px-4 bg-[#050505] border-t border-white/5">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-emerald-400 font-mono text-xs uppercase tracking-widest">Cases Verificáveis</span>
              <h2 className="text-3xl md:text-4xl font-bold text-white mt-2">Projetos Corporativos Executados</h2>
            </div>
            <Link to="/qsys" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-400 hover:underline">
              Conhecer a Plataforma Q-SYS <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { to: "/projetos/29", tag: "Diretoria", title: "Sala dos Diretores — Sede Nacional CRESOL", desc: "Videoconferência em um toque com captação invisível e automação Q-SYS." },
              { to: "/projetos/23", tag: "Administrativo", title: "Centro Administrativo — Cresol Chopinzinho", desc: "Integração de salas corporativas e áreas de treinamento em rede IP." },
              { to: "/projetos/30", tag: "Corporativo", title: "Sede Administrativa — CRESOL Ivaiporã", desc: "Infraestrutura audiovisual padronizada para reuniões presenciais e híbridas." },
            ].map((item) => (
              <Link key={item.to} to={item.to} className="group rounded-2xl border border-white/10 bg-zinc-950/70 hover:border-emerald-500/40 p-6 transition-colors flex flex-col">
                <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">{item.tag}</span>
                <h3 className="text-lg font-bold text-white mt-2 mb-2 group-hover:text-emerald-300 transition-colors">{item.title}</h3>
                <p className="text-sm text-zinc-400 font-light leading-relaxed mb-4 flex-1">{item.desc}</p>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">Ver estudo de caso <ArrowRight className="w-3.5 h-3.5" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Suspense fallback={<div className="relative z-10 min-h-[260px] bg-[#020617]" />}>
        <WarrantyBanner variant="qsys" title="3 Anos de Garantia Premium" description="Confiamos plenamente na robustez das nossas instalações corporativas. 3 anos de garantia integral sobre infraestrutura." />
      </Suspense>

      {/* ══════════════════════════════════════════════ */}
      {/* CONTACT FORM                                  */}
      {/* ══════════════════════════════════════════════ */}
      <section id="contato" className="py-24 px-4 relative bg-[#0a0a0a]">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Otimize Sua <span className="text-emerald-500">Boardroom</span>
            </h2>
            <p className="text-zinc-400">Nossos especialistas entrarão em contato para um diagnóstico sem compromisso.</p>
            <p className="text-xs text-zinc-500 mt-2">Projetos permanentes de engenharia AV corporativa — não realizamos locação de salas ou coworking.</p>
          </div>

          <SpotlightCard className="rounded-[2rem] p-6 md:p-12 border border-white/10 bg-zinc-950/50">
            {isSuccess ? (
              <div className="text-center py-12">
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold mb-4">Solicitação Recebida!</h3>
                <Button onClick={() => setIsSuccess(false)} variant="outline" className="rounded-full">Nova solicitação</Button>
              </div>
            ) : (
              <form className="space-y-6" onSubmit={handleSubmit} onInvalid={() => { (window as any).dataLayer = (window as any).dataLayer || []; (window as any).dataLayer.push({ event: 'form_error', error_type: 'html_validation_failed' }); }}>
                <input type="text" name="honeypot" className="hidden" value={formData.honeypot} onChange={(e) => setFormData({...formData, honeypot: e.target.value})} />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-300">Nome</label>
                    <Input onBlur={(e) => { if(e.target.value.trim() !== '') trackFormStart(e.target.id || e.target.name, 'corporativo') }} required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="Seu nome" className="bg-white/5 border-white/10 focus-visible:ring-emerald-500 h-14 text-white placeholder:text-zinc-500 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-300">WhatsApp/Telefone</label>
                    <Input onBlur={(e) => { if(e.target.value.trim() !== '') trackFormStart(e.target.id || e.target.name, 'corporativo') }} required value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} placeholder="(11) 90000-0000" className="bg-white/5 border-white/10 focus-visible:ring-emerald-500 h-14 text-white placeholder:text-zinc-500 rounded-xl" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">E-mail Profissional</label>
                  <Input onBlur={(e) => { if(e.target.value.trim() !== '') trackFormStart(e.target.id || e.target.name, 'corporativo') }} required type="email" onInvalid={(e) => (e.target as HTMLInputElement).setCustomValidity("Digite um endereço de e-mail válido")} onInput={(e) => (e.target as HTMLInputElement).setCustomValidity("")} value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} placeholder="seu@empresa.com.br" className="bg-white/5 border-white/10 focus-visible:ring-emerald-500 h-14 text-white placeholder:text-zinc-500 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Quantas salas você precisa otimizar?</label>
                  <Textarea onBlur={(e) => { if(e.target.value.trim() !== '') trackFormStart(e.target.id || e.target.name, 'corporativo') }} required value={formData.message} onChange={(e) => setFormData({...formData, message: e.target.value})} placeholder="Descreva sua necessidade..." className="bg-white/5 border-white/10 focus-visible:ring-emerald-500 min-h-[140px] p-4 resize-none text-white placeholder:text-zinc-500 rounded-xl" />
                </div>

                <div className="flex justify-center pt-2 min-h-[65px]">
                  <FormTurnstile onSuccess={setTurnstileToken} />
                </div>
                
                {submitError && <div className="text-red-500 text-sm text-center">{submitError}</div>}

                <Magnetic>
                  <Button disabled={isSubmitting} type="submit" size="lg" className="w-full h-14 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-lg font-bold">
                  {isSubmitting ? "Enviando..." : "Falar com Especialista"}
                </Button>
                </Magnetic>
              </form>
            )}
          </SpotlightCard>
        </div>
      </section>

      <Suspense fallback={<div className="min-h-[200px] w-full flex items-center justify-center"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div></div>}>
        <AeoFaq faqs={[
          {
            question: "Como acabar com o chiado, microfonia e o eco na nossa sala de reunião?",
            answer: "O segredo não está em comprar equipamentos mais caros e soltos, mas no projeto e na integração certa para o seu espaço. A Sonus analisa a acústica e o formato da sala para criar um sistema discreto que elimina o eco, a microfonia e o ruído de fundo — deixando a conversa limpa para quem está na mesa e para quem participa online."
          },
          {
            question: "É possível fazer videoconferência sem aquele monte de cabos na mesa?",
            answer: "Sim! Montamos salas de alto padrão onde toda a tecnologia fica discreta e fora do caminho. Você controla as câmeras, a iluminação e inicia sua reunião no Microsoft Teams, Zoom ou Google Meet com apenas um toque em um painel elegante na mesa. Zero cabos enrolados."
          },
          {
            question: "Qual o melhor equipamento de áudio e vídeo para sala de diretoria?",
            answer: "O melhor sistema é aquele que funciona em um toque e que ninguém percebe que está lá. Em vez de uma lista pronta de equipamentos, definimos cada detalhe de acordo com o tamanho da sala, o formato da mesa e a rotina da diretoria — usando o ecossistema Q-SYS para integrar som, vídeo e controle com estabilidade pela rede da empresa."
          }
        ]} />
        <TestimonialSection testimonials={CORPORATE_TESTIMONIALS} />
        <LPFooter />
        <WhatsAppButton message="Olá! Gostaria de otimizar minha sala de reunião." />
        <StickyCtaBar />
      </Suspense>
    </div>
  )
}
