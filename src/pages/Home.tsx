import { BentoEspecialidades } from "@/components/ui/BentoEspecialidades"
import { AboutExperience } from "@/components/ui/AboutExperience";
import { useState, useEffect, lazy, Suspense } from "react"
import { useLocation, useNavigate, Link } from "react-router-dom"
import { motion,  } from "framer-motion"
import { ArrowRight,  } from "lucide-react"

import { trackLeadConversion, trackWhatsAppClick } from "@/lib/metaPixel"
import { logLead, getUserGeo } from "@/lib/analytics"
import { sendLeadEmail } from "@/lib/emailService"
import { SEO } from "../components/SEO"
import { ORG_ID, SITE_URL, SONUS_OFFER_CATALOG, SONUS_ORGANIZATION, buildBreadcrumb, buildGraph } from "@/lib/schema"

const HeroVisual = lazy(() => import("@/components/ui/HeroVisual").then(m => ({ default: m.HeroVisual })))
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { FormTurnstile } from "@/components/ui/FormTurnstile"


const SocialProofBar = lazy(() => import("@/components/ui/SocialProofBar").then(m => ({ default: m.SocialProofBar })))
const ClientMarquee = lazy(() => import("@/components/ui/ClientMarquee").then(m => ({ default: m.ClientMarquee })))
const TestimonialSection = lazy(() => import("@/components/ui/TestimonialSection").then(m => ({ default: m.TestimonialSection })));
const ContactVault3D = lazy(() => import("@/components/home/ContactVault3D").then(m => ({ default: m.ContactVault3D })));
const AeoFaq = lazy(() => import("@/components/ui/AeoFaq").then(m => ({ default: m.AeoFaq })));

const HOME_FAQS = [
  {
    question: "Como funciona um projeto audiovisual da Sonus Pro Audio do diagnóstico à entrega?",
    answer:
      "Todo projeto começa com diagnóstico técnico e simulação acústica 3D do ambiente antes da compra dos equipamentos. Em seguida, fazemos a especificação completa, pré-montagem e validação em laboratório próprio, instalação limpa sem expor cabeamento, treinamento da equipe local e entrega com 3 anos de garantia.",
  },
  {
    question: "A Sonus atende apenas no Paraná ou executa projetos em todo o Brasil e América Latina?",
    answer:
      "Nossa sede fica em Francisco Beltrão (PR), mas atendemos presencialmente e executamos projetos completos em todo o Brasil e América Latina (LATAM), incluindo fornecimento de equipamentos, integração Q-SYS, comissionamento e suporte técnico contínuo.",
  },
  {
    question: "A Sonus faz locação de equipamentos para eventos ou coworking de salas de reunião?",
    answer:
      "Não. A Sonus Pro Audio atua exclusivamente com engenharia, venda e instalação de sistemas audiovisuais permanentes e integrados à rede corporativa, educacional, legislativa, religiosa ou de entretenimento — não alugamos espaços físicos nem locamos som para eventos pontuais.",
  },
  {
    question: "Por que a Sonus utiliza a plataforma Q-SYS em projetos corporativos, educacionais e estúdios?",
    answer:
      "A arquitetura Q-SYS unifica processamento de áudio, roteamento de vídeo e automação em uma única plataforma sobre rede IP padrão. Isso permite operação em um único toque para professores, diretores e operadores, além de monitoramento remoto pela nuvem com Q-SYS Reflect por engenheiros com certificações oficiais Q-SYS Level 2 e VisionSuite.",
  },
  {
    question: "Qual é a garantia técnica e como funciona o suporte após a instalação?",
    answer:
      "Entregamos 3 anos de garantia sobre toda a infraestrutura e instalação técnica executada pela Sonus, além de suporte remoto e monitoramento em nuvem via Q-SYS Reflect para diagnosticar e corrigir eventuais ocorrências na rede sem parar a operação.",
  },
];

export function Home() {
  const location = useLocation()
  const navigate = useNavigate()
  
  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0)
  }, [location.pathname, location.hash])

  const [formData, setFormData] = useState({ name: "", phone: "", email: "", message: "", honeypot: "" })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")
  const [, setTurnstileToken] = useState("")
  const [isFormFocused, setIsFormFocused] = useState(false)

  const handleHeroWhatsApp = () => {
    trackWhatsAppClick("whatsapp_hero", "home")
    getUserGeo().then((geo) => {
      logLead({
        type: "whatsapp",
        source: "/",
        city: geo.city || "Desconhecida",
        region: geo.region || "Desconhecida",
        country: geo.country || "BR",
        device: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? "Mobile" : "Desktop",
        timestamp: Date.now(),
        whatsappOrigin: "whatsapp_hero",
      })
    }).catch(() => {})
    const text = "Olá! Gostaria de falar com a engenharia da Sonus sobre um projeto audiovisual."
    window.open(`https://wa.me/5546920013151?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer")
  }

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
      source: "Página Inicial (Home)",
      utms,
    })

    const firestorePromise = getUserGeo().then((geo) =>
      logLead({
        type: 'form',
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        source: 'Página Inicial (Home)',
        city: geo.city || 'Desconhecida',
        region: geo.region || 'Desconhecida',
        country: geo.country || 'BR',
        device: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
        timestamp: Date.now(),
        utms
      })
    )

    await Promise.allSettled([emailPromise, firestorePromise])

    ;(window as any).dataLayer = (window as any).dataLayer || [];
    trackLeadConversion('form_home', 500, 'BRL')
    localStorage.removeItem('sonus_utms'); navigate("/obrigado")
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#050505] text-zinc-100 font-sans selection:bg-cyan-500/30 selection:text-white">
      <SEO 
        title="Sonus Pro Audio | Engenharia Audiovisual e Automação Q-SYS" 
        description="Projetos e instalação de áudio, vídeo e automação Q-SYS para empresas, universidades, estúdios, auditórios, plenários e igrejas. Brasil e LATAM." 
        url={`${SITE_URL}/`}
        schema={buildGraph(
          {
            "@type": "Service",
            "@id": `${SITE_URL}/#service`,
            name: "Engenharia e Integração de Áudio, Vídeo e Automação",
            provider: { "@id": ORG_ID },
            areaServed: SONUS_ORGANIZATION.areaServed,
            hasOfferCatalog: SONUS_OFFER_CATALOG,
          },
          buildBreadcrumb([{ name: "Início", path: "/" }])
        )}
      />

      {/* Navbar is rendered by AppLayout */}

      {/* VIBRANT HIGH-TECH HERO */}
      <section className="relative z-10 min-h-screen flex items-center pt-28 pb-20 bg-[#050505]">
        {/* Background Orbs Wrapper (Prevents horizontal scroll without clipping the 3D element) */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.15)_0%,transparent_60%)] pointer-events-none z-0 translate-x-1/3 -translate-y-1/3" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.1)_0%,transparent_60%)] pointer-events-none z-0 -translate-x-1/3 translate-y-1/3" />
        </div>

        <div className="container px-4 md:px-8 xl:px-16 relative z-10 mx-auto w-full max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            <div className="lg:col-span-7 flex flex-col items-start">
              <motion.div 
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="inline-flex items-center gap-3 px-4 py-2 rounded-full border border-cyan-500/20 bg-cyan-500/10 backdrop-blur-md mb-8 shadow-[0_0_20px_rgba(6,182,212,0.1)]"
              >
                <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Integração Audiovisual Premium</span>
              </motion.div>

              <motion.h1 
                initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="text-4xl sm:text-6xl md:text-7xl lg:text-[5rem] break-words hyphens-auto font-black tracking-tighter leading-[1] text-white drop-shadow-2xl"
              >
                Integração de <br className="hidden lg:block" /> Áudio e Vídeo <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-600">para Ambientes Profissionais.</span>
              </motion.h1>

              <motion.p 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.3 }}
                className="mt-6 text-lg md:text-xl text-zinc-300 font-light max-w-xl leading-relaxed"
              >
                Projetamos e instalamos sistemas permanentes de som, videoconferência e automação Q-SYS para empresas, universidades, estúdios de podcast, auditórios, plenários e igrejas — tecnologia discreta, fácil de operar e integrada à rede.
              </motion.p>

              <motion.div 
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col sm:flex-row flex-wrap items-center gap-4 mt-10 w-full"
                >
                  <Link to="/projetos" onClick={() => { (window as any).dataLayer = (window as any).dataLayer || []; (window as any).dataLayer.push({ event: "navigate_projetos_hero" }); }} className="group relative w-full sm:w-auto inline-flex items-center justify-center gap-4 bg-white text-black px-8 py-4 rounded-xl font-bold uppercase tracking-widest text-xs lg:text-sm shadow-[0_0_30px_rgba(255,255,255,0.2)] hover:shadow-[0_0_40px_rgba(255,255,255,0.4)] transition-all duration-300 hover:-translate-y-1">
                    Nossos Projetos
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <button type="button" onClick={handleHeroWhatsApp} className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl border border-white/20 bg-white/5 text-white hover:bg-white/10 font-bold uppercase tracking-widest text-xs lg:text-sm transition-all duration-300 hover:-translate-y-1">Falar com Engenharia</button>
                  <Link to="/solucoes" onClick={() => { (window as any).dataLayer = (window as any).dataLayer || []; (window as any).dataLayer.push({ event: "navigate_solucoes_hero" }); }} className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl border border-white/10 text-zinc-300 hover:text-white hover:border-white/30 font-bold uppercase tracking-widest text-xs transition-all duration-300 hover:bg-white/5">
                    Nossas Soluções
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                  </Link>
                </motion.div>
            </div>

            <div className="lg:col-span-5 flex justify-center lg:justify-end">
               <Suspense fallback={<div className="w-full h-[420px] sm:h-[480px] md:h-[600px]" />}>
                 <HeroVisual />
               </Suspense>
            </div>

          </div>
        </div>
      </section>

      

            <Suspense fallback={null}>
          <ClientMarquee />
        </Suspense>

        {/* APPLE-STYLE BESPOKE BENTO GRID */}
      <BentoEspecialidades />

      {/* METRICS / SOCIAL PROOF */}
      <section id="sobre" className="py-20 bg-zinc-950 border-y border-white/10 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.05)_0%,transparent_100%)]" />
        <div className="relative z-10">
          <Suspense fallback={null}>
            <SocialProofBar />
          </Suspense>
        </div>
      </section>

      {/* ABOUT (NOSSA HISTÓRIA) */}
      <AboutExperience />

      {/* TESTIMONIALS */}
      <Suspense fallback={null}>
        <TestimonialSection />
      </Suspense>

      {/* AEO FAQ */}
      <Suspense fallback={null}>
        <AeoFaq faqs={HOME_FAQS} title="Perguntas Frequentes" subtitle="Engenharia Audiovisual & Atendimento" />
      </Suspense>

      {/* CONTACT FORM */}
      <section id="contato" className="py-32 px-4 bg-[#050505] border-t border-white/10 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[1000px] bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.05)_0%,transparent_50%)] pointer-events-none" />
        <Suspense fallback={null}>
          <ContactVault3D isFocused={isFormFocused} />
        </Suspense>

        <div className="max-w-4xl mx-auto relative z-10 bg-zinc-900/90 backdrop-blur-md border border-white/10 rounded-[3rem] p-8 md:p-16 shadow-2xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-white mb-4">Pronto para blindar seu espaço?</h2>
            <p className="text-lg text-zinc-400 font-light">Fale com nossos especialistas e agende uma consultoria técnica.</p>
            <p className="text-xs text-zinc-500 mt-3">Atuação exclusiva em projetos permanentes de engenharia audiovisual — não realizamos locação de equipamentos ou espaços.</p>
          </div>

          <form onSubmit={handleSubmit} onFocusCapture={() => setIsFormFocused(true)} onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsFormFocused(false); }} className="space-y-6">
            <input type="text" name="honeypot" className="hidden" tabIndex={-1} autoComplete="off" value={formData.honeypot} onChange={(e) => setFormData({ ...formData, honeypot: e.target.value })} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Nome Completo</label>
                <Input required placeholder="Ex: João Silva" className="bg-black/50 border-white/10 h-14 text-white focus-visible:ring-1 focus-visible:ring-cyan-500 rounded-xl" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Telefone / WhatsApp</label>
                <Input required type="tel" placeholder="(00) 00000-0000" className="bg-black/50 border-white/10 h-14 text-white focus-visible:ring-1 focus-visible:ring-cyan-500 rounded-xl" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">E-mail Profissional</label>
              <Input required type="email" placeholder="joao@empresa.com.br" className="bg-black/50 border-white/10 h-14 text-white focus-visible:ring-1 focus-visible:ring-cyan-500 rounded-xl" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Detalhes do Projeto</label>
              <Textarea required placeholder="Descreva brevemente o que você precisa..." className="bg-black/50 border-white/10 min-h-[120px] text-white focus-visible:ring-1 focus-visible:ring-cyan-500 rounded-xl resize-none" value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} />
            </div>

            <div className="pt-2 min-h-[65px]">
              <FormTurnstile onSuccess={setTurnstileToken} />
            </div>

            {submitError && <div className="text-red-400 text-sm font-medium p-4 bg-red-400/10 border border-red-400/20 rounded-xl">{submitError}</div>}

            <Button type="submit" disabled={isSubmitting} className="w-full h-16 bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500 rounded-xl font-bold uppercase tracking-widest text-sm transition-all duration-300 shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)]">
              {isSubmitting ? "Enviando..." : "Solicitar Consultoria Técnica"}
            </Button>
          </form>
        </div>
      </section>

      
      

      
    </div>
  )
}
