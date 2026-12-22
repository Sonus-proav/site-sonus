import { useParams, Link } from "react-router-dom"
import { FadeIn } from "@/components/ui/FadeIn"
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, AlertCircle, CheckCircle2, MessageCircle } from "lucide-react"
import { getProjects, getCachedProjects, optimizeImageUrl, type Project } from "@/lib/publicStorage"
import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useRef } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { SEO } from "../components/SEO"
import { Helmet } from "react-helmet-async"
import { PreferredSourceBadge } from "@/components/PreferredSourceBadge"
import { ORG_ID, SITE_URL, buildBreadcrumb, buildGraph } from "@/lib/schema"
import { trackWhatsAppClick } from "@/lib/metaPixel"
import { logLead, getUserGeo } from "@/lib/analytics"

function getVerticalInfo(category?: string) {
  const cat = (category || "").toLowerCase()
  if (cat.includes("audit") || cat.includes("teatro")) {
    return { label: "Auditórios e Teatros", path: "/auditorios-e-teatros" }
  }
  if (cat.includes("igreja") || cat.includes("templo")) {
    return { label: "Igrejas e Templos", path: "/igrejas-e-templos" }
  }
  if (cat.includes("corp") || cat.includes("sala")) {
    return { label: "Salas Corporativas", path: "/salas-reuniao" }
  }
  return { label: "Todas as Soluções", path: "/solucoes" }
}

export function ProjectDetails() {
  const { id } = useParams()
  const [project, setProject] = useState<Project | null>(() => {
    const cached = getCachedProjects()
    return cached ? cached.find(p => p.id === Number(id)) || null : null
  })
  const [loading, setLoading] = useState(!getCachedProjects())
  const [allProjects, setAllProjects] = useState<Project[]>(() => getCachedProjects() || [])
  const [currentImgIndex, setCurrentImgIndex] = useState(0)

  const [touchStart, setTouchStart] = useState<number | null>(null)
  const touchEndRef = useRef<number | null>(null)

  const minSwipeDistance = 50

  const onTouchStart = (e: React.TouchEvent) => {
    touchEndRef.current = null
    setTouchStart(e.targetTouches[0].clientX)
  }

  const onTouchMove = (e: React.TouchEvent) => {
    touchEndRef.current = e.targetTouches[0].clientX
  }

  const onTouchEnd = () => {
    if (!touchStart || !touchEndRef.current) return
    const distance = touchStart - touchEndRef.current
    const isLeftSwipe = distance > minSwipeDistance
    const isRightSwipe = distance < -minSwipeDistance
    
    if (!project?.images) return
    
    if (isLeftSwipe && project.images.length > 1) {
      setCurrentImgIndex((prev) => (prev + 1) % project.images!.length)
    } else if (isRightSwipe && project.images.length > 1) {
      setCurrentImgIndex((prev) => (prev - 1 + project.images!.length) % project.images!.length)
    }
  }

  useEffect(() => {
    setCurrentImgIndex(0)
    getProjects().then(projects => {
      setAllProjects(projects)
      setProject(projects.find(p => p.id === Number(id)) || null)
      setLoading(false)
    }).catch(() => {
      setProject(null)
      setLoading(false)
    })
  }, [id])

  useEffect(() => {
    if (project) {
      (window as any).dataLayer = (window as any).dataLayer || [];
      (window as any).dataLayer.push({ 
        event: 'view_case_study', 
        project_name: project.title,
        project_category: project.category 
      });
    }
  }, [project])


  if (loading) {
    return (
      <div className="min-h-screen pt-24 pb-16 md:pt-32 md:pb-24">
        <div className="container px-4 md:px-6">
          <Skeleton className="w-48 h-10 rounded-full mb-8" />
          <article className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:p-12 items-start">
            <Skeleton className="w-full aspect-[4/3] rounded-2xl" />
            <div className="flex flex-col h-full justify-center">
              <div className="bg-white/50 dark:bg-black/40 border border-black/10 dark:border-white/10 p-8 md:p-6 md:p-12 rounded-3xl transition-colors duration-300">
                <Skeleton className="w-32 h-4 mb-4" />
                <Skeleton className="w-3/4 h-10 mb-4" />
                <Skeleton className="w-full h-32" />
              </div>
            </div>
          </article>
        </div>
      </div>
    )
  }

  const hasMultipleImages = project?.images && project.images.length > 1

  if (!project) {
    return (
      <div className="min-h-screen pt-24 pb-16 md:pt-32 md:pb-24 flex flex-col items-center justify-center">
        <SEO 
          title="Projeto não encontrado | Sonus" 
          description="O projeto que você está procurando não existe." 
          noindex={true}
        />
        <h1 className="text-3xl text-black dark:text-white font-bold mb-4 transition-colors duration-300">Projeto não encontrado</h1>
        <Link to="/projetos" className="text-primary hover:underline flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Voltar aos projetos
        </Link>
      </div>
    )
  }

  const verticalInfo = getVerticalInfo(project.category)

  const handleCaseWhatsApp = () => {
    trackWhatsAppClick("whatsapp_case_cta", "project_details")
    getUserGeo().then((geo) => {
      logLead({
        type: "whatsapp",
        source: `/projetos/${project.id}`,
        city: geo.city || "Desconhecida",
        region: geo.region || "Desconhecida",
        country: geo.country || "BR",
        device: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? "Mobile" : "Desktop",
        timestamp: Date.now(),
        whatsappOrigin: "whatsapp_case_cta",
      })
    }).catch(() => {})
    const text = `Olá! Vi o projeto "${project.title}" no portfólio da Sonus e gostaria de avaliar uma solução semelhante para o meu espaço.`
    window.open(`https://wa.me/5546920013151?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer")
  }

  const relatedProjects = (() => {
    const others = allProjects.filter(p => !p.isHidden && p.id !== project.id)
    const sameCategory = others.filter(p => p.category === project.category)
    const differentCategory = others.filter(p => p.category !== project.category)
    return [...sameCategory, ...differentCategory].slice(0, 3)
  })()

  const articleSchema = project
    ? buildGraph(
        {
          "@type": "Article",
          "@id": `${SITE_URL}/projetos/${project.id}#article`,
          headline: project.title,
          image: project.images ? [project.image, ...project.images] : [project.image],
          author: { "@id": ORG_ID },
          publisher: { "@id": ORG_ID },
          mainEntityOfPage: `${SITE_URL}/projetos/${project.id}`,
          description: project.description || "Estudo de caso e projeto audiovisual.",
          articleSection: project.category,
        },
        buildBreadcrumb([
          { name: "Início", path: "/" },
          { name: "Projetos", path: "/projetos" },
          { name: project.title, path: `/projetos/${project.id}` },
        ])
      )
    : undefined;

  return (
    <div className="min-h-screen pt-24 pb-16 md:pt-32 md:pb-24">
      <SEO 
        title={`${project.title} | Portfólio Sonus`} 
        description={project.description?.substring(0, 155) + "..." || "Conheça mais este incrível projeto audiovisual realizado pela Sonus."} 
        image={project.image}
        url={`https://sonusproaudio.com.br/projetos/${project.id}`}
        type="article"
        schema={articleSchema}
      />
      <Helmet>
        {/* Preload de todas as imagens do carrossel para troca instantânea */}
        {hasMultipleImages && project.images!.map((img, i) => (
          <link rel="preload" as="image" href={img} key={i} />
        ))}
      </Helmet>
      <div className="container px-4 md:px-6">
        
        <FadeIn>
          <Link 
            to="/projetos" 
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/20 hover:bg-black/10 dark:hover:bg-white/20 text-black dark:text-white backdrop-blur-md shadow-[0_0_15px_rgba(0,0,0,0.05)] dark:shadow-[0_0_15px_rgba(255,255,255,0.05)] transition-all mb-8 group"
          >
            <ArrowLeft className="w-5 h-5 text-primary transition-transform group-hover:-translate-x-1" />
            <span className="font-medium">Voltar para Projetos</span>
          </Link>
        </FadeIn>

        <article className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:p-12 relative">
          {/* Left Column: Image Gallery */}
          <div className="lg:sticky lg:top-28 z-10 self-start">
            <FadeIn delay={0.1}>
            <div 
              className="rounded-2xl overflow-hidden aspect-[4/3] bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 relative group transition-colors duration-300"
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            >
              <AnimatePresence initial={false}>
                <motion.img 
                  key={currentImgIndex}
                  src={hasMultipleImages ? project.images![currentImgIndex] : project.image} 
                  alt={project.seoAlt || project.title}
                  width={1200}
                  height={900}
                  loading="eager"
                  fetchPriority="high"
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5 }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-80 pointer-events-none" />

              {/* Controles do Carrossel */}
              {hasMultipleImages && (
                <>
                  <div className="absolute top-1/2 -translate-y-1/2 left-4 right-4 flex justify-between opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity z-10">
                    <button 
                      onClick={() => setCurrentImgIndex((prev) => (prev - 1 + project.images!.length) % project.images!.length)}
                      aria-label="Imagem anterior"
                      className="p-3 rounded-full bg-black/60 hover:bg-primary text-white backdrop-blur-md transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => setCurrentImgIndex((prev) => (prev + 1) % project.images!.length)}
                      aria-label="Próxima imagem"
                      className="p-3 rounded-full bg-black/60 hover:bg-primary text-white backdrop-blur-md transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                  
                  {/* Pontinhos do Carrossel */}
                  <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2 z-10">
                    {project.images!.map((_, i) => (
                      <button 
                        key={i}
                        onClick={() => setCurrentImgIndex(i)}
                        className={`w-2 h-2 rounded-full transition-all ${i === currentImgIndex ? 'bg-primary w-6' : 'bg-white/50 hover:bg-white'}`} 
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
            </FadeIn>
          </div>

          {/* Right Column: Content */}
          <FadeIn delay={0.2} className="flex flex-col h-full justify-center">
            <div className="bg-white/50 dark:bg-black/40 border border-black/10 dark:border-white/10 backdrop-blur-xl p-8 md:p-10 rounded-3xl relative overflow-hidden transition-colors duration-300">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
              
              <div className="flex flex-wrap items-center gap-3 mb-6 relative z-10">
                <span className="text-primary font-medium text-sm tracking-widest uppercase">
                  {project.category}
                </span>
                {project.tags && project.tags.map((tag, i) => (
                  <span key={i} className="bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/20 text-black dark:text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                    {tag}
                  </span>
                ))}
              </div>

              <h1 className="text-3xl md:text-3xl md:text-5xl font-bold tracking-tight text-black dark:text-white mb-8 leading-snug transition-colors duration-300 relative z-10">
                {project.title}
              </h1>
              
              <div className="space-y-8 text-zinc-600 dark:text-zinc-400 font-light leading-relaxed text-lg transition-colors duration-300 relative z-10">
                
                {/* Desafio (Problema) */}
                {project.problem && (
                  <div className="bg-orange-500/5 border border-orange-500/10 rounded-2xl p-6">
                    <h3 className="text-orange-600 dark:text-orange-400 font-bold text-xl mb-3 flex items-center gap-2">
                      <span className="bg-orange-500/20 p-2 rounded-lg"><AlertCircle className="w-5 h-5" /></span>
                      O Desafio
                    </h3>
                    <p className="whitespace-pre-wrap text-black/80 dark:text-white/80">{project.problem}</p>
                  </div>
                )}

                {/* Solução Sonus */}
                {project.solution && (
                  <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-6">
                    <h3 className="text-emerald-600 dark:text-emerald-400 font-bold text-xl mb-3 flex items-center gap-2">
                      <span className="bg-emerald-500/20 p-2 rounded-lg"><CheckCircle2 className="w-5 h-5" /></span>
                      A Solução Sonus
                    </h3>
                    <p className="whitespace-pre-wrap text-black/80 dark:text-white/80">{project.solution}</p>
                  </div>
                )}

                {/* Descrição Técnica Adicional (Opcional) */}
                {project.description && (
                  <div>
                    <h3 className="text-black dark:text-white font-semibold text-lg mb-2">Visão Geral</h3>
                    <p className="whitespace-pre-wrap">{project.description}</p>
                  </div>
                )}

                {/* Renderizador de Conteúdo Rico (Estudos de Caso / H2 / H3 / Artigos Longos) */}
                {project.content && (
                  <div 
                    className="prose prose-invert max-w-none text-black/80 dark:text-white/80"
                    dangerouslySetInnerHTML={{ __html: project.content }}
                  />
                )}

                {!project.description && !project.problem && !project.solution && !project.content && (
                  <p className="italic opacity-50">Nenhum detalhe disponível para este projeto.</p>
                )}

                <div className="pt-6 border-t border-black/10 dark:border-white/10">
                  <PreferredSourceBadge variant="editorial" placement="project_case_study" />
                </div>
              </div>
            </div>
          </FadeIn>
        </article>

        <section className="mt-16 rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-cyan-950/30 via-zinc-950/90 to-blue-950/30 p-8 md:p-12 relative overflow-hidden">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-400 mb-3">
                Engenharia Sob Medida • Brasil e LATAM
              </span>
              <h2 className="text-2xl md:text-4xl font-black tracking-tight text-white mb-3">
                Quer um resultado como este no seu espaço?
              </h2>
              <p className="text-zinc-300 text-base md:text-lg font-light leading-relaxed">
                Projetamos, simulamos acusticamente em 3D e instalamos sistemas audiovisuais permanentes com 3 anos de garantia.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCaseWhatsApp}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-sm transition-all shadow-[0_0_25px_rgba(37,211,102,0.3)]"
              >
                <MessageCircle className="w-5 h-5" />
                Falar com Engenharia no WhatsApp
              </button>
              <Link
                to={verticalInfo.path}
                className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white font-semibold text-sm transition-colors"
              >
                Ver {verticalInfo.label} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="mt-5 pt-5 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400">
            <span>Projetos permanentes — não atuamos com locação de equipamentos.</span>
            <Link to="/#contato" className="text-cyan-400 hover:underline font-medium">
              Prefere solicitar orçamento por formulário? →
            </Link>
          </div>
        </section>

        {relatedProjects.length > 0 && (
          <section aria-labelledby="related-projects-heading" className="mt-16 pt-12 border-t border-black/10 dark:border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-primary text-xs font-bold uppercase tracking-widest">Portfólio Sonus</span>
                <h2 id="related-projects-heading" className="text-2xl md:text-3xl font-bold tracking-tight text-black dark:text-white mt-1">
                  Outros Projetos Executados
                </h2>
              </div>
              <Link
                to="/projetos"
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline shrink-0"
              >
                Ver todo o portfólio <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedProjects.map((rel) => (
                <Link
                  key={rel.id}
                  to={`/projetos/${rel.id}`}
                  className="group rounded-2xl overflow-hidden bg-white/50 dark:bg-black/40 border border-black/10 dark:border-white/10 hover:border-primary/40 transition-colors flex flex-col"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-900">
                    <img
                      src={optimizeImageUrl(rel.image, 600)}
                      alt={rel.seoAlt || rel.title}
                      width={600}
                      height={450}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5 flex flex-col gap-1.5 flex-1">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                      {rel.category}
                    </span>
                    <h3 className="text-base font-bold text-black dark:text-white leading-snug group-hover:text-primary transition-colors">
                      {rel.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

      </div>
    </div>
  )
}
