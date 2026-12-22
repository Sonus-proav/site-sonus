import puppeteer from 'puppeteer';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Rotas estáticas
const baseRoutes = [
  '/',
  '/projetos',
  '/auditorios-e-teatros',
  '/plenarios-e-camaras',
  '/igrejas-e-templos',
  '/salas-reuniao',
  '/bares-e-casas-noturnas',
  '/educacao',
  '/podcasts',
  '/solucoes',
  '/qsys',
  '/links',
];

const PORT = 3000;
const app = express();
const distPath = path.join(__dirname, '../dist');
const cleanTemplatePath = path.join(distPath, 'clean_template.html');

// Serve arquivos estáticos da pasta dist
app.use(express.static(distPath));

// Fallback SPA: SEMPRE serve o template original limpo gerado pelo Vite,
// NUNCA o index.html sobrescrito com tags de outras páginas!
app.use((req, res) => {
  if (fs.existsSync(cleanTemplatePath)) {
    return res.sendFile(cleanTemplatePath);
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

const staticRouteMeta = {
  '/': { file: 'src/pages/Home.tsx', images: ['/sobre-sonus.webp'], imageTitle: 'Sonus Pro Audio — Integração de Áudio e Vídeo Profissional' },
  '/projetos': { file: 'src/pages/Projects.tsx', images: ['/pato-branco.webp'], imageTitle: 'Portfólio de Projetos Audiovisuais Sonus Pro Audio' },
  '/auditorios-e-teatros': { file: 'src/pages/AuditoriosTeatros.tsx', images: ['/auditorio-sonus.webp'], imageTitle: 'Engenharia Audiovisual para Auditórios e Teatros' },
  '/plenarios-e-camaras': { file: 'src/pages/PlenariosLanding.tsx', images: ['/plenario-thumb.webp'], imageTitle: 'Automação Audiovisual para Plenários e Câmaras' },
  '/igrejas-e-templos': { file: 'src/pages/IgrejasTemplos.tsx', images: ['/interior-matriz-xanxere.webp'], imageTitle: 'Sonorização e Acústica para Igrejas e Templos' },
  '/salas-reuniao': { file: 'src/pages/MeetingRoomsLanding.tsx', images: ['/salas-corporativas.webp'], imageTitle: 'Salas de Reunião e Videoconferência Corporativa' },
  '/bares-e-casas-noturnas': { file: 'src/pages/BaresCasasNoturnas.tsx', images: ['/soundwave-bg.webp'], imageTitle: 'Sonorização Profissional para Bares e Casas Noturnas' },
  '/educacao': { file: 'src/pages/EducacaoLanding.tsx', images: ['/teatro-unisep.webp'], imageTitle: 'Engenharia Audiovisual para Educação e Ensino Híbrido Q-SYS' },
  '/podcasts': { file: 'src/pages/PodcastsLanding.tsx', images: ['/mixer-vu-bg.webp'], imageTitle: 'Estúdios e Salas de Podcast 100% Autônomos com Q-SYS' },
  '/solucoes': { file: 'src/pages/Solucoes.tsx', images: ['/qsys-tech-bg.webp'], imageTitle: 'Ecossistema de Soluções Audiovisuais Sonus Pro Audio' },
  '/qsys': { file: 'src/pages/QSysLanding.tsx', images: ['/qsys-tech-bg.webp'], imageTitle: 'Plataforma Q-SYS — Integração AV em Rede' },
};

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getGitLastmod(relPath, fallback) {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', relPath], {
      cwd: path.join(__dirname, '..'),
      encoding: 'utf8',
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {
    // Fallback para a data atual caso o histórico Git não esteja disponível (ex.: clone shallow)
  }
  return fallback;
}

// Função para gerar o sitemap.xml
function generateSitemap(allRoutes, projectMetaMap) {
  const baseUrl = 'https://sonusproaudio.com.br';
  const nonIndexable = new Set(['/links', '/obrigado', '/admin-login', '/admin-dashboard-sonus']);
  const sitemapRoutes = allRoutes.filter((route) => !nonIndexable.has(route));
  const today = new Date().toISOString().split('T')[0];

  const latestProjectDate = Object.values(projectMetaMap)
    .map((p) => p.lastmod)
    .filter(Boolean)
    .sort()
    .pop();

  let sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`;

  for (const route of sitemapRoutes) {
    let priority = '0.8';
    let changefreq = 'monthly';
    let lastmod = today;
    let images = [];
    let imageTitle = '';

    if (route === '/') {
      priority = '1.0';
      changefreq = 'weekly';
    } else if (route.startsWith('/projetos/')) {
      priority = '0.7';
      changefreq = 'monthly';
    } else if (['/bares-e-casas-noturnas', '/igrejas-e-templos', '/auditorios-e-teatros', '/salas-reuniao', '/plenarios-e-camaras', '/educacao', '/podcasts'].includes(route)) {
      priority = '0.9';
    }

    if (route.startsWith('/projetos/') && projectMetaMap[route]) {
      const meta = projectMetaMap[route];
      lastmod = meta.lastmod || today;
      images = meta.images || [];
      imageTitle = meta.title || '';
    } else if (staticRouteMeta[route]) {
      const meta = staticRouteMeta[route];
      lastmod = getGitLastmod(meta.file, today);
      if (route === '/projetos' && latestProjectDate && latestProjectDate > lastmod) {
        lastmod = latestProjectDate;
      }
      images = meta.images.map((img) => `${baseUrl}${img}`);
      imageTitle = meta.imageTitle;
    }

    const loc = route === '/' ? `${baseUrl}/` : `${baseUrl}${route}`;
    const imageXml = images
      .map((imgUrl) => `\n    <image:image>\n      <image:loc>${escapeXml(imgUrl)}</image:loc>${imageTitle ? `\n      <image:title>${escapeXml(imageTitle)}</image:title>` : ''}\n    </image:image>`)
      .join('');

    sitemapXml += `
  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>${imageXml}
  </url>`;
  }
  sitemapXml += `\n</urlset>\n`;
  
  // Salva no dist para deploy e no public para backup
  fs.writeFileSync(path.join(distPath, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(__dirname, '../public/sitemap.xml'), sitemapXml, 'utf8');
  console.log(`[Sitemap] sitemap.xml gerado com sucesso (${sitemapRoutes.length} URLs)!`);
}

async function prerender() {
  console.log('Iniciando build de rotas dinâmicas a partir do Firebase...');
  
  // 1. Cria uma cópia limpa do template original antes de qualquer renderização
  const originalIndex = path.join(distPath, 'index.html');
  const fallback404 = path.join(distPath, '404.html');
  
  if (fs.existsSync(originalIndex)) {
    fs.copyFileSync(originalIndex, cleanTemplatePath);
    fs.copyFileSync(originalIndex, fallback404);
    console.log('✅ Salvo template limpo e fallback 404.html');
  } else {
    console.error('❌ dist/index.html não encontrado!');
    process.exit(1);
  }

  // Busca os projetos diretamente da base de dados oficial (Firebase REST API) com paginação completa
  let projectRoutes = [];
  const projectMetaMap = {};
  const today = new Date().toISOString().split('T')[0];
  try {
    const baseFirestoreUrl = "https://firestore.googleapis.com/v1/projects/sonus-site-ae590/databases/(default)/documents/projects";
    const allDocs = [];
    let pageToken = "";

    do {
      const apiUrl = `${baseFirestoreUrl}?pageSize=100${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`;
      const res = await fetch(apiUrl);
      if (!res.ok) {
        console.error('[Erro Firebase] Resposta não OK:', res.status);
        break;
      }
      const json = await res.json();
      if (json.documents && json.documents.length > 0) {
        allDocs.push(...json.documents);
      }
      pageToken = json.nextPageToken || "";
    } while (pageToken);

    if (allDocs.length > 0) {
      const visibleProjects = allDocs.filter(doc => {
        return !(doc.fields?.isHidden?.booleanValue === true);
      });
      projectRoutes = visibleProjects.map(doc => {
        const id = parseInt(doc.fields?.id?.integerValue || doc.fields?.id?.stringValue || "0");
        const route = `/projetos/${id}`;
        const mainImg = doc.fields?.image?.stringValue || "";
        const extraImgs = doc.fields?.images?.arrayValue?.values
          ? doc.fields.images.arrayValue.values.map(v => v?.stringValue || "")
          : [];
        const uniqueImages = [...new Set([mainImg, ...extraImgs].filter(u => typeof u === 'string' && u.startsWith('https://')))];
        const updateDate = doc.updateTime && /^\d{4}-\d{2}-\d{2}/.test(doc.updateTime)
          ? doc.updateTime.split('T')[0]
          : today;

        projectMetaMap[route] = {
          id,
          title: doc.fields?.title?.stringValue || `Projeto ${id}`,
          lastmod: updateDate,
          images: uniqueImages,
        };
        return route;
      });
      console.log(`[Banco de Dados] Encontrados ${projectRoutes.length} projetos visíveis (de ${allDocs.length} documentos).`);
    }
  } catch (e) {
    console.error('[Erro Firebase] Falha ao buscar projetos na API:', e);
  }

  const routes = [...baseRoutes, ...projectRoutes];

  console.log('Iniciando servidor estático local para prerenderização...');
  const server = app.listen(PORT, async () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);

    const browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--no-zygote'
      ]
    });

    for (const route of routes) {
      console.log(`Prerenderizando a rota: ${route}...`);
      const page = await browser.newPage();

      await page.evaluateOnNewDocument(() => {
        window.__SONUS_PRERENDER__ = true;
      });
      
      await page.setRequestInterception(true);
      page.on('request', (req) => {
        const url = req.url();
        if (
          url.includes('google-analytics') ||
          url.includes('facebook') ||
          url.includes('googletagmanager') ||
          url.includes('challenges.cloudflare.com')
        ) {
          req.abort();
        } else {
          req.continue();
        }
      });

      try {
        await page.goto(`http://localhost:${PORT}${route}`, { waitUntil: 'networkidle2', timeout: 15000 });
      } catch (err) {
        console.warn(`[Prerender] Aviso ao carregar ${route} (continuando):`, err.message);
      }
      await new Promise(r => setTimeout(r, 600));
      let html = await page.content();
      html = html.replace(/<script[^>]*id="cf-turnstile-script"[^>]*><\/script>/gi, '');
      
      const isHome = route === '/';
      
      if (isHome) {
        // Grava a Home diretamente em dist/index.html
        fs.writeFileSync(path.join(distPath, 'index.html'), html);
        console.log(`✅ Salvo: ${path.join(distPath, 'index.html')}`);
      } else {
        // Grava tanto em /rota/index.html quanto em /rota.html
        // Isso resolve completamente o conflito de 308 redirect no Cloudflare Pages!
        let routeDir = path.join(distPath, route);
        if (!fs.existsSync(routeDir)) {
          fs.mkdirSync(routeDir, { recursive: true });
        }
        const dirIndexFile = path.join(routeDir, 'index.html');
        fs.writeFileSync(dirIndexFile, html);

        const cleanRoute = route.replace(/^\//, '');
        const directHtmlFile = path.join(distPath, `${cleanRoute}.html`);
        const parentDir = path.dirname(directHtmlFile);
        if (!fs.existsSync(parentDir)) {
          fs.mkdirSync(parentDir, { recursive: true });
        }
        fs.writeFileSync(directHtmlFile, html);
        console.log(`✅ Salvo: ${dirIndexFile} e ${directHtmlFile}`);
      }
      
      await page.close();
    }

    await browser.close();
    server.close();
    
    // Remove o clean_template temporário
    if (fs.existsSync(cleanTemplatePath)) {
      fs.unlinkSync(cleanTemplatePath);
    }
    
    generateSitemap(routes, projectMetaMap);
    
    console.log('🎉 Prerenderização concluída com sucesso!');
  });
}

prerender().catch(err => {
  console.error('Erro na prerenderização:', err);
  process.exit(1);
});
