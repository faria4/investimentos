// Pilares: guia de investimentos e liderança
// Conteúdo em content/<aba>/<secao>/<item>.md ; catálogo em content/investimentos/catalogo.json

const conteudo = document.getElementById('conteudo');
const lateral = document.getElementById('lateral');
const layout = document.getElementById('layout');

let catalogo = null;
const prontos = new Set(); // itens que já têm arquivo .md

const ESCALAS = {
  risco: ['', 'Muito baixo', 'Baixo', 'Médio', 'Alto', 'Muito alto'],
  liquidez: ['', 'Muito baixa', 'Baixa', 'Média', 'Alta', 'Muito alta'],
  trabalho: ['', 'Passivo', 'Pouco', 'Moderado', 'Muito', 'Vira um emprego']
};

const CAIXAS = {
  EXEMPLO: ['exemplo', 'Exemplo'],
  ARMADILHA: ['armadilha', 'Armadilha'],
  GOLPE: ['golpe', 'Sinal de golpe'],
  DICA: ['dica', 'Dica'],
  LEGAL: ['legal', '🟢 Legal'],
  CINZA: ['cinza', '🟡 Zona cinzenta'],
  CRIME: ['crime', '🔴 Crime']
};

// ---------- utilidades ----------
function todasSecoes() {
  return [...catalogo.secoes, ...catalogo.transversais];
}
function acharItem(id) {
  for (const s of todasSecoes()) {
    const i = s.itens.findIndex(x => x.id === id);
    if (i >= 0) return { secao: s, item: s.itens[i], indice: i };
  }
  return null;
}
function listaPlana() {
  const l = [];
  [...catalogo.transversais, ...catalogo.secoes].forEach(s => s.itens.forEach(it => l.push({ secao: s, item: it })));
  return l;
}
function caminhoArquivo(secaoId, itemId) {
  return `content/investimentos/${secaoId}/${itemId}.md`;
}

// Front matter simples: linhas "chave: valor" entre ---
function separarFicha(texto) {
  const m = texto.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  if (!m) return { meta: {}, corpo: texto };
  const meta = {};
  m[1].split('\n').forEach(l => {
    const p = l.indexOf(':');
    if (p > 0) meta[l.slice(0, p).trim()] = l.slice(p + 1).trim().replace(/^"(.*)"$/, '$1');
  });
  return { meta, corpo: texto.slice(m[0].length) };
}

function renderEscala(tipo, valor) {
  const n = Math.max(0, Math.min(5, parseInt(valor, 10) || 0));
  let barras = '';
  for (let i = 1; i <= 5; i++) barras += `<span class="${i <= n ? 'on' : ''}"></span>`;
  return `<div class="escala ${tipo}">${barras}</div><div class="escala-legenda">${ESCALAS[tipo][n] || ''}</div>`;
}

function renderFicha(meta) {
  const campos = [
    ['capital', 'Capital mínimo'],
    ['retorno', 'Retorno esperado'],
    ['payback', 'Payback'],
    ['impostos', 'Impostos']
  ];
  let html = '';
  campos.forEach(([k, nome]) => {
    if (meta[k]) html += `<div class="campo"><div class="nome">${nome}</div><div class="valor">${meta[k]}</div></div>`;
  });
  ['risco', 'liquidez', 'trabalho'].forEach(k => {
    if (meta[k]) {
      const nome = { risco: 'Risco', liquidez: 'Liquidez', trabalho: 'Trabalho exigido' }[k];
      html += `<div class="campo"><div class="nome">${nome}</div>${renderEscala(k, meta[k])}</div>`;
    }
  });
  return html ? `<div class="ficha">${html}</div>` : '';
}

// Transforma "> [!EXEMPLO] ..." em caixas coloridas
function aplicarCaixas(raiz) {
  raiz.querySelectorAll('blockquote').forEach(bq => {
    const p = bq.querySelector('p');
    if (!p) return;
    const m = p.innerHTML.match(/^\s*\[!(\w+)\]\s*(.*)$/s);
    if (!m || !CAIXAS[m[1].toUpperCase()]) return;
    const [classe, rotulo] = CAIXAS[m[1].toUpperCase()];
    bq.classList.add(classe);
    const resto = m[2].trim();
    p.innerHTML = resto;
    const t = document.createElement('div');
    t.className = 'caixa-titulo';
    t.textContent = rotulo;
    bq.prepend(t);
    if (!p.innerHTML.trim()) p.remove();
  });
}

// ---------- lateral ----------
function montarLateral(ativoId) {
  const estado = JSON.parse(sessionStorageSafe('gruposFechados') || '[]');
  let html = `<input class="busca" id="busca" placeholder="Buscar investimento…" autocomplete="off">`;
  html += `<a href="#/investimentos" class="rotulo-lateral" style="display:block;text-decoration:none">Visão geral</a>`;
  const bloco = (secoes, rotulo) => {
    let h = rotulo ? `<div class="rotulo-lateral">${rotulo}</div>` : '';
    secoes.forEach(s => {
      const fechado = estado.includes(s.id) && !s.itens.some(i => i.id === ativoId);
      h += `<div class="grupo ${fechado ? 'fechado' : ''}" data-grupo="${s.id}">
        <button type="button">${s.icone} ${s.titulo}<span class="seta">▼</span></button><ul>`;
      s.itens.forEach(it => {
        h += `<li><a href="#/investimentos/${it.id}" class="${it.id === ativoId ? 'ativo' : ''}" data-busca="${(it.titulo + ' ' + s.titulo).toLowerCase()}">
          <span class="ponto ${prontos.has(it.id) ? 'pronto' : ''}"></span>${it.titulo}</a></li>`;
      });
      h += `</ul></div>`;
    });
    return h;
  };
  html += bloco(catalogo.transversais, 'Guias');
  html += bloco(catalogo.secoes, 'Investimentos');
  lateral.innerHTML = html;

  lateral.querySelectorAll('.grupo > button').forEach(b => {
    b.addEventListener('click', () => {
      const g = b.parentElement;
      g.classList.toggle('fechado');
      const fechados = [...lateral.querySelectorAll('.grupo.fechado')].map(x => x.dataset.grupo);
      sessionStorageSafe('gruposFechados', JSON.stringify(fechados));
    });
  });
  const busca = lateral.querySelector('#busca');
  busca.addEventListener('input', () => {
    const q = busca.value.trim().toLowerCase();
    lateral.querySelectorAll('.grupo').forEach(g => {
      let algum = false;
      g.querySelectorAll('li').forEach(li => {
        const ok = !q || li.querySelector('a').dataset.busca.includes(q);
        li.style.display = ok ? '' : 'none';
        if (ok) algum = true;
      });
      g.style.display = algum ? '' : 'none';
      if (q) g.classList.remove('fechado');
    });
  });
}

function sessionStorageSafe(k, v) {
  try {
    if (v === undefined) return sessionStorage.getItem(k);
    sessionStorage.setItem(k, v);
  } catch (e) { return null; }
}

// ---------- páginas ----------
function paginaInicio() {
  layout.classList.add('sem-lateral');
  conteudo.innerHTML = `
    <section class="hero">
      <h1>Pilares</h1>
      <p>Um guia pessoal sobre os dois fundamentos que sustentam uma vida bem construída: saber fazer o dinheiro trabalhar e saber liderar pessoas.</p>
    </section>
    <div class="pilares">
      <a class="pilar" href="#/investimentos">
        <div class="icone">📈</div><h3>Investimentos</h3>
        <p>Imóveis, energia, negócios, franquias, empresas, royalties e muito mais. Cada um com ficha técnica, números e armadilhas.</p>
        <span class="tag">${prontos.size} de ${listaPlana().length} prontos</span>
      </a>
      <a class="pilar" href="#/lideranca">
        <div class="icone">🧭</div><h3>Liderança</h3>
        <p>Como conduzir pessoas, montar times e tomar decisões.</p>
        <span class="tag">Em breve</span>
      </a>
      <a class="pilar" href="#/ferramentas">
        <div class="icone">🧮</div><h3>Ferramentas</h3>
        <p>Calculadoras de payback, TIR, comparação com o CDI e financiamento SAC x Price.</p>
        <span class="tag">4 calculadoras</span>
      </a>
    </div>`;
}

function paginaInvestimentos() {
  layout.classList.remove('sem-lateral');
  montarLateral(null);
  let cards = '';
  catalogo.secoes.forEach(s => {
    const feitos = s.itens.filter(i => prontos.has(i.id)).length;
    const primeiro = s.itens[0].id;
    cards += `<a class="cat" href="#/investimentos/${primeiro}">
      <div class="topo"><span class="icone">${s.icone}</span><span class="conta">${feitos}/${s.itens.length}</span></div>
      <h3>${s.titulo}</h3><p>${s.descricao}</p>
      <div class="barra-progresso"><span style="width:${(feitos / s.itens.length) * 100}%"></span></div></a>`;
  });
  conteudo.innerHTML = `
    <h1>Investimentos</h1>
    <p style="color:var(--suave);font-size:1.08rem">Um mapa de tudo em que dá para colocar dinheiro além da bolsa: dos clássicos aos pouco conhecidos. Cada investimento tem a mesma ficha técnica, para comparar um com o outro.</p>
    <div class="aviso">Material de estudo, com exemplos hipotéticos. Não é recomendação de investimento. Números de mercado mudam: confira sempre a data e a fonte de cada dado.</div>
    <p>Comece por <a href="#/investimentos/como-ler-as-fichas">Como ler as fichas</a> e pela <a href="#/investimentos/renda-fixa-como-regua">régua da renda fixa</a>.</p>
    <div class="categorias">${cards}</div>`;
}

async function paginaItem(id) {
  layout.classList.remove('sem-lateral');
  const achado = acharItem(id);
  if (!achado) return pagina404();
  montarLateral(id);
  const { secao, item } = achado;

  const plana = listaPlana();
  const pos = plana.findIndex(x => x.item.id === id);
  const ant = plana[pos - 1], prox = plana[pos + 1];
  const navega = `<div class="navega">
    ${ant ? `<a href="#/investimentos/${ant.item.id}"><small>← Anterior</small>${ant.item.titulo}</a>` : '<span></span>'}
    ${prox ? `<a class="prox" href="#/investimentos/${prox.item.id}"><small>Próximo →</small>${prox.item.titulo}</a>` : '<span></span>'}
  </div>`;
  const migalha = `<div class="migalha"><a href="#/investimentos">Investimentos</a> › ${secao.icone} ${secao.titulo}</div>`;

  let texto = null;
  try {
    const r = await fetch(caminhoArquivo(secao.id, id), { cache: 'no-cache' });
    if (r.ok) texto = await r.text();
  } catch (e) { /* sem arquivo */ }

  if (!texto) {
    conteudo.innerHTML = `<div class="ficha-cabecalho">${migalha}<h1>${item.titulo}</h1></div>
      <div class="embreve"><strong>Em construção.</strong> Esta ficha vai trazer:
        <ul><li>Capital mínimo, retorno esperado e payback</li><li>Risco, liquidez e trabalho exigido</li>
        <li>Como é tributado</li><li>Como começar, passo a passo</li><li>Armadilhas comuns</li>
        <li>Exemplo numérico completo, comparado com o CDI</li></ul></div>${navega}`;
    window.scrollTo(0, 0);
    return;
  }

  const { meta, corpo } = separarFicha(texto);
  const titulo = meta.titulo || item.titulo;
  conteudo.innerHTML = `<div class="ficha-cabecalho">${migalha}<h1>${titulo}</h1>
      ${meta.resumo ? `<p class="resumo">${meta.resumo}</p>` : ''}</div>
    ${renderFicha(meta)}
    ${meta.atualizado ? `<p style="font-size:.8rem;color:var(--suave);margin-top:.5rem">Dados atualizados em ${meta.atualizado}</p>` : ''}
    <div class="md">${marked.parse(corpo)}</div>${navega}`;
  aplicarCaixas(conteudo);
  window.scrollTo(0, 0);
}

function paginaLideranca() {
  layout.classList.add('sem-lateral');
  conteudo.innerHTML = `<h1>Liderança</h1>
    <div class="embreve">Esta aba será construída depois da aba de Investimentos.</div>`;
}

function pagina404() {
  layout.classList.add('sem-lateral');
  conteudo.innerHTML = `<h1>Página não encontrada</h1><p><a href="#/">Voltar ao início</a></p>`;
}

// ---------- roteador ----------
async function rotear() {
  const partes = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
  const aba = partes[0] || '';
  document.querySelectorAll('.abas a').forEach(a => a.classList.toggle('ativa', a.dataset.aba === aba));
  lateral.classList.remove('aberta');

  if (!aba) return paginaInicio();
  if (aba === 'investimentos') return partes[1] ? paginaItem(partes[1]) : paginaInvestimentos();
  if (aba === 'ferramentas') { layout.classList.add('sem-lateral'); return Calc.pagina(conteudo, partes[1]); }
  if (aba === 'lideranca') return paginaLideranca();
  pagina404();
}

async function descobrirProntos() {
  // Verifica quais fichas já têm arquivo (requisições leves em paralelo)
  const checagens = listaPlana().map(async ({ secao, item }) => {
    try {
      const r = await fetch(caminhoArquivo(secao.id, item.id), { method: 'HEAD', cache: 'no-cache' });
      if (r.ok) prontos.add(item.id);
    } catch (e) { /* ignora */ }
  });
  await Promise.all(checagens);
}

async function iniciar() {
  try {
    const r = await fetch('content/investimentos/catalogo.json', { cache: 'no-cache' });
    catalogo = await r.json();
  } catch (e) {
    conteudo.innerHTML = '<p>Não foi possível carregar o catálogo. Abra o site por um servidor (GitHub Pages ou um servidor local), não direto do arquivo.</p>';
    return;
  }
  await descobrirProntos();
  document.getElementById('menuBtn').addEventListener('click', () => lateral.classList.toggle('aberta'));
  window.addEventListener('hashchange', rotear);
  rotear();
}

iniciar();
