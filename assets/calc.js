// Calculadoras do guia
const Calc = (() => {
  const brl = v => isFinite(v) ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }) : '—';
  const pct = v => isFinite(v) ? (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%' : '—';
  const parse = t => { t = String(t).trim(); if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); return parseFloat(t) || 0; };
  const num = id => parse(document.getElementById(id).value);
  const anualParaMensal = a => Math.pow(1 + a, 1 / 12) - 1;
  const tempo = meses => {
    if (!isFinite(meses)) return 'Não se paga';
    const a = Math.floor(meses / 12), m = Math.round(meses % 12);
    return [a ? `${a} ano${a > 1 ? 's' : ''}` : '', m ? `${m} ${m > 1 ? 'meses' : 'mês'}` : ''].filter(Boolean).join(' e ') || '0';
  };
  const caixa = (nome, valor, cls = '') => `<div class="item ${cls}"><div class="nome">${nome}</div><div class="valor">${valor}</div></div>`;

  const LISTA = {
    payback: {
      titulo: 'Payback',
      desc: 'Em quanto tempo o investimento devolve o dinheiro colocado.',
      campos: [
        ['investimento', 'Investimento inicial (R$)', '300000'],
        ['fluxo', 'Ganho líquido mensal (R$)', '1800'],
        ['cresc', 'Reajuste anual do ganho (%)', '4'],
        ['taxa', 'Custo de oportunidade: CDI líquido ao ano (%)', '11']
      ],
      calcular() {
        const inv = num('investimento'), f0 = num('fluxo'), g = num('cresc') / 100, i = anualParaMensal(num('taxa') / 100);
        let acum = 0, acumD = 0, simples = Infinity, desc = Infinity, f = f0;
        for (let m = 1; m <= 600; m++) {
          if (m > 1 && (m - 1) % 12 === 0) f *= 1 + g;
          acum += f; acumD += f / Math.pow(1 + i, m);
          if (simples === Infinity && acum >= inv) simples = m;
          if (desc === Infinity && acumD >= inv) { desc = m; break; }
        }
        const yieldA = (f0 * 12) / inv;
        return `<div class="resultado">
          ${caixa('Payback simples', tempo(simples))}
          ${caixa('Payback descontado', tempo(desc), desc === Infinity ? 'ruim' : 'destaque')}
          ${caixa('Retorno anual sobre o capital', pct(yieldA))}
        </div>
        <div class="veredito">O payback descontado considera que o dinheiro poderia estar rendendo no CDI. É o número mais honesto para comparar.</div>`;
      }
    },
    tir: {
      titulo: 'TIR e VPL',
      desc: 'Taxa de retorno real de um projeto com fluxos anuais e valor de venda no final.',
      campos: [
        ['investimento', 'Investimento inicial (R$)', '300000'],
        ['fluxos', 'Fluxos líquidos anuais (R$), separados por ponto e vírgula', '21600; 22464; 23362; 24297; 25269', 'largo'],
        ['residual', 'Valor de venda no último ano (R$)', '365000'],
        ['taxa', 'Taxa de desconto (CDI líquido ao ano, %)', '11']
      ],
      calcular() {
        const inv = num('investimento'), res = num('residual'), r = num('taxa') / 100;
        const fl = document.getElementById('fluxos').value.split(';').map(parse);
        if (!fl.length) return '';
        const cf = [-inv, ...fl];
        cf[cf.length - 1] += res;
        const vpl = t => cf.reduce((s, c, k) => s + c / Math.pow(1 + t, k), 0);
        let lo = -0.99, hi = 5, tir = NaN;
        if (vpl(lo) * vpl(hi) < 0) {
          for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; (vpl(lo) * vpl(mid) <= 0) ? hi = mid : lo = mid; }
          tir = (lo + hi) / 2;
        }
        const v = vpl(r);
        return `<div class="resultado">
          ${caixa('TIR', pct(tir), tir > r ? 'destaque' : 'ruim')}
          ${caixa(`VPL a ${pct(r)}`, brl(v), v >= 0 ? 'destaque' : 'ruim')}
          ${caixa('Anos', fl.length)}
        </div>
        <div class="veredito">${tir > r ? 'A TIR supera a taxa de desconto: o projeto rende mais que deixar o dinheiro no CDI.' : 'A TIR fica abaixo da taxa de desconto: o CDI renderia mais, sem trabalho e sem risco.'}</div>`;
      }
    },
    cdi: {
      titulo: 'Comparador com o CDI',
      desc: 'Vale o trabalho? Compara o patrimônio final do investimento com o mesmo dinheiro parado no CDI.',
      campos: [
        ['capital', 'Capital investido (R$)', '300000'],
        ['renda', 'Renda líquida mensal do investimento (R$)', '1500'],
        ['valoriz', 'Valorização anual do ativo (%)', '5'],
        ['cdi', 'CDI ao ano (%)', '13.65'],
        ['ir', 'IR sobre a renda fixa (%)', '15'],
        ['anos', 'Horizonte (anos)', '10']
      ],
      calcular() {
        const K = num('capital'), R = num('renda'), va = num('valoriz') / 100, cdi = num('cdi') / 100, ir = num('ir') / 100, n = Math.round(num('anos') * 12);
        const iLiq = anualParaMensal(cdi * (1 - ir));
        // Renda fixa: tudo rendendo no CDI líquido (simplificação: IR sobre o rendimento anual)
        const rf = K * Math.pow(1 + iLiq, n);
        // Investimento: ativo valoriza; rendas reinvestidas no CDI líquido
        const ativo = K * Math.pow(1 + va, n / 12);
        let caixaRendas = 0;
        for (let m = 1; m <= n; m++) caixaRendas = caixaRendas * (1 + iLiq) + R;
        const total = ativo + caixaRendas;
        const melhor = total > rf;
        return `<div class="resultado">
          ${caixa('Investimento ao final', brl(total), melhor ? 'destaque' : '')}
          ${caixa('Renda fixa ao final', brl(rf), melhor ? '' : 'destaque')}
          ${caixa('Diferença', brl(total - rf), melhor ? 'destaque' : 'ruim')}
        </div>
        <div class="veredito">${melhor
          ? `O investimento ganha por ${brl(total - rf)} em ${n / 12} anos. Pergunte-se: essa diferença paga o risco, a falta de liquidez e o trabalho?`
          : `A renda fixa ganha por ${brl(rf - total)}, sem risco e sem trabalho. O investimento só faz sentido se houver um ganho que a conta não mostra.`}</div>
        <p style="font-size:.8rem;color:var(--suave);margin-top:.8rem">Simplificação: não considera custos de compra e venda, vacância, nem imposto sobre ganho de capital do ativo. Cada ficha detalha esses custos.</p>`;
      }
    },
    financiamento: {
      titulo: 'Financiamento SAC x Price',
      desc: 'Compara as duas tabelas mais usadas em financiamento imobiliário.',
      campos: [
        ['valor', 'Valor financiado (R$)', '400000'],
        ['juros', 'Juros ao ano (%)', '11.5'],
        ['prazo', 'Prazo (meses)', '360']
      ],
      calcular() {
        const P = num('valor'), i = anualParaMensal(num('juros') / 100), n = Math.round(num('prazo'));
        const amort = P / n;
        const sac1 = amort + P * i, sacN = amort + amort * i;
        const sacJuros = i * P * (n + 1) / 2;
        const pmt = P * i / (1 - Math.pow(1 + i, -n));
        const priceJuros = pmt * n - P;
        return `<div class="resultado">
          ${caixa('SAC: 1ª parcela', brl(sac1))}
          ${caixa('SAC: última parcela', brl(sacN))}
          ${caixa('SAC: total de juros', brl(sacJuros), sacJuros < priceJuros ? 'destaque' : '')}
          ${caixa('Price: parcela fixa', brl(pmt))}
          ${caixa('Price: total de juros', brl(priceJuros), priceJuros < sacJuros ? 'destaque' : 'ruim')}
          ${caixa('Diferença de juros', brl(priceJuros - sacJuros))}
        </div>
        <div class="veredito">A SAC começa com parcelas maiores, mas paga menos juros no total. A Price tem parcela fixa e cabe melhor no orçamento no início. Seguro e taxas do banco não estão incluídos.</div>`;
      }
    }
  };

  function pagina(alvo, id) {
    if (!id || !LISTA[id]) {
      alvo.innerHTML = `<h1>Ferramentas</h1>
        <p style="color:var(--suave)">Calculadoras usadas nas fichas de investimento.</p>
        <div class="calc-grid">${Object.entries(LISTA).map(([k, c]) =>
          `<a class="cat" href="#/ferramentas/${k}"><h3>${c.titulo}</h3><p>${c.desc}</p></a>`).join('')}</div>`;
      return;
    }
    const c = LISTA[id];
    alvo.innerHTML = `<div class="ficha-cabecalho"><div class="migalha"><a href="#/ferramentas">Ferramentas</a></div>
      <h1>${c.titulo}</h1><p class="resumo">${c.desc}</p></div>
      <div class="calc"><div class="campos">${c.campos.map(([cid, rot, val, cls]) =>
        `<label class="${cls || ''}">${rot}<input id="${cid}" value="${val}" inputmode="decimal"></label>`).join('')}</div>
      <div id="saida"></div></div>`;
    const atualizar = () => { document.getElementById('saida').innerHTML = c.calcular(); };
    alvo.querySelectorAll('input').forEach(i => i.addEventListener('input', atualizar));
    atualizar();
    window.scrollTo(0, 0);
  }

  return { pagina };
})();
