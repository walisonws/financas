// Testes dos cálculos de dinheiro do Provifin.
// Pega as funções direto do index.html (bloco "CÁLCULOS DE DINHEIRO") e confere, com casos reais,
// o valor esperado x o valor calculado. Não usa banco nem internet.
// Rodar:  node testes-calculos/teste.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(aqui, '..', 'index.html'), 'utf8');
const ini = html.indexOf('// ══ CÁLCULOS DE DINHEIRO');
const fim = html.indexOf('// ══ FIM DOS CÁLCULOS DE DINHEIRO');
if(ini < 0 || fim < 0) throw new Error('Não achei o bloco de cálculos no index.html');
const meses = html.match(/const MESES = \[[^\]]+\];/)[0];
const ctx = vm.createContext({ console });
vm.runInContext(meses + '\n' + html.slice(ini, fim) + `
;globalThis.C = { centavos, r2, _somaV, somaNum, _redV, _redN, fmt, fmtSigned, parseBR, mesParaIndice, mesDeIndice,
  mesSlugDe, mesSeguinteLabel, mesSeguinteSlug, chaveFixo, fixoPausado, resumoMes, fotoDoMes, calcFechamento,
  hashTxt, idContaGerada, fixosParaGerar, gerarContasDoMes, dividirParcelas, usoDoLimite, guardadoDe, calcDinheiro };`, ctx);
const C = ctx.C;

// ── como era ANTES (cópia do código antigo, só para comparar) ──
const antigo = {
  soma: l => l.reduce((a,b)=>a+(b.valor||0),0),
  fmtSigned: n => { const v=n||0; return (v<0?'- ':'') + 'R$ ' + Math.abs(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}); },
  metaDigitada: val => parseFloat(val.replace(',','.')),                                   // definirMeta
  limiteDigitado: val => parseFloat(String(val).replace(/\./g,'').replace(',','.')),        // salvarLimiteCat / revisar
  parcelas(val, total, pagas, tipo){                                                         // calcParcelas
    const r2 = n => Math.round(n*100)/100;
    const cada = tipo==='total' ? r2(val/total) : r2(val);
    const lista = [];
    for(let n=pagas+1; n<=total; n++){ let v = cada; if(tipo==='total' && n===total) v = r2(val - cada*(total-1)); lista.push(v); }
    return lista;
  },
  // gerarFixosRecorrentes: marcava o mês ANTES de copiar e copiava do último mês com QUALQUER conta
  fonteDaGeracao(fixos, alvo){
    const ai = C.mesParaIndice(alvo), porMes = {};
    fixos.forEach(f=>{ const i = C.mesParaIndice(f.mes); if(i>=0 && i<ai) (porMes[i]=porMes[i]||[]).push(f); });
    const idx = Object.keys(porMes).map(Number).sort((a,b)=>b-a);
    if(!idx.length) return [];
    const ja = new Set(); const novos = [];
    for(const f of porMes[idx[0]]){ if(f.parc) continue; const k = C.chaveFixo(f); if(ja.has(k)) continue; ja.add(k); novos.push(f); }
    return novos;
  },
  // o fluxo antigo inteiro: marca o mês, depois copia; se o app fechar no meio, a próxima abertura vê o mês marcado e sai
  async gerar(b, alvo, cairNa){
    if(b.marcador === alvo) return;
    b.marcador = alvo;
    let n = 0;
    for(const f of antigo.fonteDaGeracao(b.lista(), alvo)){
      if(cairNa !== undefined && n >= cairNa) throw new Error('app fechou');
      b.fixos['old'+n] = { ...f, mes:alvo, pago:false }; n++;
    }
  },
};

// ── jeito de mostrar os resultados ──
let ok = 0, falhou = 0;
const linhas = [];
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function confere(nome, esperado, calculado, antes){
  const passou = igual(esperado, calculado);
  passou ? ok++ : falhou++;
  const txt = v => typeof v === 'string' ? v : JSON.stringify(v);
  linhas.push(`${passou ? '✔' : '✘'} ${nome}\n     esperado: ${txt(esperado)}   calculado: ${txt(calculado)}` +
    (antes !== undefined ? `   (antes: ${txt(antes)})` : ''));
}
function secao(t){ linhas.push(`\n── ${t} ──`); }

// ═══════════════════════════════════════════════════════════════════════════
secao('1. Precisão (centavos) e formato do dinheiro');
confere('R$ 10,10 + R$ 5,20 = R$ 15,30 exatos', 15.3, C._somaV([{valor:10.10},{valor:5.20}]), antigo.soma([{valor:10.10},{valor:5.20}]));
confere('R$ 0,10 + R$ 0,20 = R$ 0,30 exatos', 0.3, C._somaV([{valor:0.1},{valor:0.2}]), antigo.soma([{valor:0.1},{valor:0.2}]));
const mil = Array.from({length:1000}, ()=>({valor:0.1}));
confere('1.000 lançamentos de R$ 0,10 = R$ 100,00', 100, C._somaV(mil), antigo.soma(mil));
confere('reduce(_redV) igual a _somaV', C._somaV(mil), mil.reduce(C._redV, 0));
confere('saldo 0,30 − 0,10 − 0,20 mostra "R$ 0,00" (sem "-")', 'R$ 0,00',
  C.fmtSigned(0.3 - 0.1 - 0.2), antigo.fmtSigned(0.3 - 0.1 - 0.2));
confere('fmt(1500) = R$ 1.500,00', 'R$ 1.500,00', C.fmt(1500));
confere('fmt(0,50) = R$ 0,50', 'R$ 0,50', C.fmt(0.5));
confere('fmt(10000,99) = R$ 10.000,99', 'R$ 10.000,99', C.fmt(10000.99));
confere('fmtSigned(-50) = - R$ 50,00', '- R$ 50,00', C.fmtSigned(-50));
confere('parseBR("R$ 1.500,00") = 1500', 1500, C.parseBR('R$ 1.500,00'));
confere('parseBR("0,50") = 0,5', 0.5, C.parseBR('0,50'));
confere('parseBR("R$ 10.000,99") = 10000,99', 10000.99, C.parseBR('R$ 10.000,99'));
confere('parseBR("1.500") = 1500 (ponto de milhar)', 1500, C.parseBR('1.500'));
confere('parseBR("1.5") = 1,5', 1.5, C.parseBR('1.5'));
confere('parseBR("10,999") arredonda para 11,00', 11, C.parseBR('10,999'));
confere('parseBR("abc") = 0', 0, C.parseBR('abc'));
confere('meta de gastos digitada "1.500" = R$ 1.500,00', 1500, C.parseBR('1.500'), antigo.metaDigitada('1.500'));
confere('meta de gastos digitada "1.500,00" = R$ 1.500,00', 1500, C.parseBR('1.500,00'), antigo.metaDigitada('1.500,00'));
confere('limite digitado "1.5" = R$ 1,50', 1.5, C.parseBR('1.5'), antigo.limiteDigitado('1.5'));

// ═══════════════════════════════════════════════════════════════════════════
secao('2. Entradas, saídas e saldo do mês');
const DEZ = 'Dezembro 2026', NOV = 'Novembro 2026', OUT = 'Outubro 2026', JAN = 'Janeiro 2027';
const vazio = C.resumoMes({ganhos:[],gastos:[],fixos:[]}, DEZ, { pids:['a'], caixaDe:()=>0 });
confere('mês vazio: tudo zero', [0,0,0,0,0], [vazio.totalGanho, vazio.totalGastoDiario, vazio.totalFixo, vazio.totalCaixa, vazio.saldo]);
const vazioComCaixa = C.resumoMes({}, DEZ, { pids:['a'], caixaDe:()=>250.5 });
confere('mês vazio com saldo inicial R$ 250,50: saldo = 250,50', 250.5, vazioComCaixa.saldo);

const dados = {
  ganhos: [
    {_key:'g1', pid:'a', valor:1500, mes:DEZ}, {_key:'g2', pid:'a', valor:85.35, mes:DEZ},
    {_key:'g3', pid:'b', valor:2200.10, mes:DEZ}, {_key:'g4', pid:'a', valor:999, mes:NOV},
  ],
  gastos: [
    {_key:'s1', pid:'a', valor:10.10, mes:DEZ, cat:'Alimentação'}, {_key:'s2', pid:'a', valor:5.20, mes:DEZ, cat:'Alimentação'},
    {_key:'s3', pid:'b', valor:300, mes:DEZ, cat:'Trabalho'},
  ],
  fixos: [
    {_key:'f1', pid:'a', nome:'Luz', valor:120.45, mes:DEZ, pago:true, cat:'Moradia'},
    {_key:'f2', pid:'a', nome:'Internet', valor:99.90, mes:DEZ, pago:false},
    {_key:'f3', pid:'b', nome:'Aluguel cadeira', valor:400, mes:DEZ, pago:true, cat:'Trabalho'},
    {_key:'f4', pid:'b', nome:'Academia', valor:89.90, mes:DEZ, pago:false, pausado:true},
    {_key:'f5', pid:'a', nome:'Seguro', valor:50, mes:DEZ, pago:true, pausado:true},   // paga e depois "pula": o dinheiro saiu
  ],
};
const caixa = { a:100, b:0 };
const rA = C.resumoMes(dados, DEZ, { pids:['a'], caixaDe:p=>caixa[p] });
// a: 100 + 1500 + 85,35 − 10,10 − 5,20 − 120,45 − 50 = 1499,60
confere('pessoa A: entradas', 1585.35, rA.totalGanho);
confere('pessoa A: gastos do dia a dia', 15.3, rA.totalGastoDiario);
confere('pessoa A: contas pagas (inclui a paga que foi marcada "pula")', 170.45, rA.totalFixo);
confere('pessoa A: contas a pagar (Internet)', 99.9, rA.totalAPagar);
confere('pessoa A: saldo = 100 + 1585,35 − 15,30 − 170,45', 1499.6, rA.saldo);
const rT = C.resumoMes(dados, DEZ, { caixaPids:['a','b'], caixaDe:p=>caixa[p] });
confere('todos: saldo = A + B', C.r2(rA.saldo + C.resumoMes(dados, DEZ, { pids:['b'], caixaDe:p=>caixa[p] }).saldo), rT.saldo);
confere('todos: conta pausada e não paga não entra em "a pagar"', 99.9, rT.totalAPagar);
confere('lançamento de Novembro não entra em Dezembro', 1585.35, rA.totalGanho);
const rApagando = C.resumoMes(dados, DEZ, { pids:['a'], caixaDe:p=>caixa[p], ignorar:new Set(['g1']) });
confere('lançamento sendo apagado (desfazer em 4 s) sai da conta', 85.35, rApagando.totalGanho);
const semMes = C.resumoMes({ ganhos:[{pid:'a', valor:10}] }, DEZ, { pids:['a'], mesPadrao:DEZ });
confere('lançamento antigo sem mês conta no mês de hoje', 10, semMes.totalGanho);
const neg = C.resumoMes({ ganhos:[{pid:'a',valor:100,mes:DEZ}], gastos:[{pid:'a',valor:350.75,mes:DEZ}] }, DEZ, { pids:['a'], caixaDe:()=>0 });
confere('saldo negativo: 100 − 350,75 = −250,75', -250.75, neg.saldo);
confere('saldo negativo aparece com "-"', '- R$ 250,75', C.fmtSigned(neg.saldo));
confere('gastos por categoria (com contas pagas)', {Alimentação:15.3, Moradia:120.45, Outros:50}, rA.categorias);
confere('conta paga e "pula este mês" não fica como pausada', false, C.fixoPausado(dados.fixos[4]));
confere('conta não paga e "pula este mês" fica pausada', true, C.fixoPausado(dados.fixos[3]));
// Correção de um lançamento antigo muda o mês dele (cálculo sempre ao vivo)
const corrigido = JSON.parse(JSON.stringify(dados)); corrigido.ganhos[3].valor = 1099;
confere('corrigir lançamento de Novembro muda só Novembro', [1099, 1585.35],
  [C.resumoMes(corrigido, NOV, {pids:['a']}).totalGanho, C.resumoMes(corrigido, DEZ, {pids:['a']}).totalGanho]);

// ═══════════════════════════════════════════════════════════════════════════
secao('3. Compras parceladas');
const p100 = C.dividirParcelas(100, 3, 0, 'total');
confere('R$ 100 em 3x = 33,33 + 33,33 + 33,34', [33.33, 33.33, 33.34], p100.lista.map(p=>p.valor));
let todasExatas = true, pior = null;
for(let t = 2; t <= 72; t++){
  for(const v of [0.99, 1, 10, 99.99, 100, 333.33, 1234.56, 2999.9, 10000.99, 99999.99]){
    if(C.centavos(v) < t) continue;
    const pl = C.dividirParcelas(v, t, 0, 'total');
    const soma = C.somaNum(pl.lista.map(p=>p.valor));
    if(C.centavos(soma) !== C.centavos(v) || pl.lista.some(p=>!(p.valor > 0))){ todasExatas = false; pior = {v, t, soma}; }
  }
}
confere('2 a 72 parcelas, vários valores: soma sempre = total e nenhuma parcela zerada/negativa', true, todasExatas, pior || undefined);
const p72 = C.dividirParcelas(1234.56, 72, 0, 'total');
confere('R$ 1.234,56 em 72x: 72 parcelas, soma 1.234,56', [72, 1234.56], [p72.lista.length, C.somaNum(p72.lista.map(p=>p.valor))]);
const pPagas = C.dividirParcelas(1000, 10, 3, 'total');
confere('10x de R$ 1.000 com 3 já pagas: lança 7, da 4ª à 10ª, soma 700', [7, 4, 10, 700],
  [pPagas.lista.length, pPagas.lista[0].n, pPagas.lista[6].n, C.somaNum(pPagas.lista.map(p=>p.valor))]);
const pCada = C.dividirParcelas(150, 12, 0, 'cada');
confere('12x de R$ 150 (valor de cada) = R$ 1.800', 1800, C.somaNum(pCada.lista.map(p=>p.valor)));
const pequeno = C.dividirParcelas(0.15, 10, 0, 'total');
confere('R$ 0,15 em 10x: nenhuma parcela negativa, soma 0,15', [true, 0.15],
  [pequeno.lista.every(p=>p.valor>0), C.somaNum(pequeno.lista.map(p=>p.valor))], antigo.parcelas(0.15, 10, 0, 'total'));
confere('R$ 0,05 em 10x: avisa que é pequeno demais', 'Valor pequeno demais para 10 parcelas', C.dividirParcelas(0.05, 10, 0, 'total').erro);
confere('1x não é parcelado', 'Diga em quantas vezes (de 2 a 72)', C.dividirParcelas(100, 1, 0, 'total').erro);
confere('já pagas não pode ser igual ao total', 'Já pagas tem que ser menos que 5', C.dividirParcelas(100, 5, 5, 'total').erro);

// ═══════════════════════════════════════════════════════════════════════════
secao('4. Contas fixas do mês novo (geração)');
// Banco de mentira em memória, com "transação" (criar só se não existir) igual ao Firebase.
function bancoFalso(fixosIniciais, marcador){
  const b = { fixos:{}, marcador, escritas:0 };
  fixosIniciais.forEach((f,i)=>{ b.fixos[f._key || ('x'+i)] = { ...f }; });
  b.lista = () => Object.entries(b.fixos).map(([k,v])=>({ ...v, _key:k }));
  b.io = (opc={}) => ({
    lerMarcador: async ()=> b.marcador,
    gravarMarcador: async m => { if(opc.falharMarcador) throw new Error('caiu a internet'); b.marcador = m; },
    fixos: ()=> opc.listaVelha || b.lista(),
    criarSeNaoExistir: async (id, conta) => {
      await new Promise(r=>setTimeout(r, Math.random()*3));          // outro celular pode gravar no meio
      if(opc.recusar) throw new Error('PERMISSION_DENIED');
      if(opc.cairNa !== undefined && b.escritas >= opc.cairNa) throw new Error('app fechou');
      if(b.fixos[id]) return false;
      b.fixos[id] = { ...conta }; b.escritas++; return true;
    },
  });
  b.doMes = m => b.lista().filter(f=>f.mes===m);
  return b;
}
const base = [
  { _key:'n1', pid:'a', nome:'Luz', valor:120.45, mes:NOV, pago:true, dia:10, ts:1 },
  { _key:'n2', pid:'a', nome:'Internet', valor:99.90, mes:NOV, pago:false, ts:2 },
  { _key:'n3', pid:'b', nome:'Aluguel cadeira', valor:400, mes:NOV, pago:true, ts:3, cat:'Trabalho' },
  { _key:'n4', pid:'b', nome:'Academia', valor:89.90, mes:NOV, pausado:true, ts:4 },
  { _key:'n5', pid:'a', nome:'Celular', valor:1200, mes:NOV, pago:true, parc:{n:2,t:5,id:'P'}, ts:5 },
  { _key:'d5', pid:'a', nome:'Celular', valor:1200, mes:DEZ, pago:false, parc:{n:3,t:5,id:'P'}, ts:5 },
];
{
  const b = bancoFalso(base, NOV);
  const r = await C.gerarContasDoMes(b.io(), DEZ, 1000);
  const doDez = b.doMes(DEZ);
  confere('gera Luz, Internet, Aluguel e Academia (parcela não se repete)', 4, r.criadas);
  confere('contas geradas ficam pendentes e Academia volta normal', true, doDez.filter(f=>!f.parc).every(f=>f.pago===false && !f.pausado));
  confere('valores copiados certinhos', 710.25, C._somaV(doDez.filter(f=>!f.parc)));
  confere('mês fica marcado como gerado', DEZ, b.marcador);
  const r2 = await C.gerarContasDoMes(b.io(), DEZ, 2000);
  confere('rodar de novo não duplica', [0, 5], [r2.criadas, b.doMes(DEZ).length]);
}
{
  const b = bancoFalso(base, NOV);
  await Promise.all([C.gerarContasDoMes(b.io(), DEZ, 1000), C.gerarContasDoMes(b.io(), DEZ, 1001), C.gerarContasDoMes(b.io(), DEZ, 1002)]);
  confere('três celulares gerando ao mesmo tempo: sem duplicar', 5, b.doMes(DEZ).length);
}
{
  const b = bancoFalso(base, NOV);
  let erro = null;
  try{ await C.gerarContasDoMes(b.io({ cairNa:2 }), DEZ, 1000); }catch(e){ erro = e.message; }
  confere('app fecha no meio da geração: mês NÃO fica marcado', [NOV, 'app fechou'], [b.marcador, erro]);
  confere('… só 2 das 4 contas chegaram', 3, b.doMes(DEZ).length);
  b.escritas = 0;
  await C.gerarContasDoMes(b.io(), DEZ, 3000);
  confere('… ao abrir de novo, completa (4 contas + parcela) e marca o mês', [5, DEZ], [b.doMes(DEZ).length, b.marcador]);
  // Como era antes: marcava o mês antes de copiar, então a segunda abertura não fazia nada.
  const v = bancoFalso(base, NOV);
  try{ await antigo.gerar(v, DEZ, 2); }catch(e){}
  await antigo.gerar(v, DEZ);
  confere('(comparação com o jeito antigo, mesmo app fechando no meio)', 5, b.doMes(DEZ).length, v.doMes(DEZ).length);
}
{
  const b = bancoFalso(base, NOV);
  try{ await C.gerarContasDoMes(b.io({ recusar:true }), DEZ, 1000); }catch(e){}
  confere('banco recusa (teste grátis vencido): mês não fica marcado, tenta de novo depois de pagar', NOV, b.marcador);
  await C.gerarContasDoMes(b.io(), DEZ, 1000);
  confere('… depois de liberar, as contas vêm', 5, b.doMes(DEZ).length);
}
{
  // Ninguém abriu o app em Novembro: Novembro só tem a parcela (criada em Outubro). Dezembro copia de Outubro.
  const out = [
    { _key:'o1', pid:'a', nome:'Luz', valor:118, mes:OUT, ts:1 }, { _key:'o2', pid:'a', nome:'Internet', valor:99.9, mes:OUT, ts:2 },
    { _key:'p1', pid:'a', nome:'TV', valor:300, mes:OUT, parc:{n:1,t:3,id:'T'}, ts:3 },
    { _key:'p2', pid:'a', nome:'TV', valor:300, mes:NOV, parc:{n:2,t:3,id:'T'}, ts:3 },
    { _key:'p3', pid:'a', nome:'TV', valor:300, mes:DEZ, parc:{n:3,t:3,id:'T'}, ts:3 },
  ];
  const b = bancoFalso(out, OUT);
  await C.gerarContasDoMes(b.io(), DEZ, 1000);
  confere('mês pulado (só tinha parcela): Dezembro recebe Luz e Internet de Outubro',
    ['Internet','Luz'], b.doMes(DEZ).filter(f=>!f.parc).map(f=>f.nome).sort(), antigo.fonteDaGeracao(out, DEZ).map(f=>f.nome));
}
{
  // Em Novembro a Netflix "acabou" (apagada). Dezembro não pode trazer de volta de Outubro.
  const fx = [
    { _key:'o1', pid:'a', nome:'Luz', valor:118, mes:OUT }, { _key:'o2', pid:'a', nome:'Netflix', valor:39.9, mes:OUT },
    { _key:'n1', pid:'a', nome:'Luz', valor:121, mes:NOV },
  ];
  const b = bancoFalso(fx, NOV);
  await C.gerarContasDoMes(b.io(), DEZ, 1000);
  confere('conta que acabou no mês passado não volta', ['Luz'], b.doMes(DEZ).map(f=>f.nome));
  confere('usa o valor mais novo (Luz de Novembro: 121)', 121, b.doMes(DEZ)[0].valor);
}
{
  const fx = [
    { _key:'n1', pid:'a', nome:'Cartão', valor:500, mes:NOV, ts:1 }, { _key:'n2', pid:'a', nome:'Cartão', valor:230.5, mes:NOV, ts:2 },
  ];
  const b = bancoFalso(fx, NOV);
  await C.gerarContasDoMes(b.io(), DEZ, 1000);
  confere('duas contas com o mesmo nome: as duas vêm', [2, 730.5], [b.doMes(DEZ).length, C._somaV(b.doMes(DEZ))], antigo.fonteDaGeracao(fx, DEZ).length);
}
{
  const fx = [ ...base, { _key:'manual', pid:'a', nome:'luz', valor:130, mes:DEZ } ];   // alguém já pôs a Luz de Dezembro à mão
  const b = bancoFalso(fx, NOV);
  await C.gerarContasDoMes(b.io(), DEZ, 1000);
  confere('conta já lançada à mão no mês não duplica', 1, b.doMes(DEZ).filter(f=>f.nome.toLowerCase()==='luz').length);
}
{
  const b = bancoFalso(base, null);
  await C.gerarContasDoMes(b.io(), DEZ, 1000);
  confere('primeira vez (conta nova): só marca, não copia nada', [DEZ, 1], [b.marcador, b.doMes(DEZ).length]);
}
{
  confere('id da conta gerada é sempre o mesmo', C.idContaGerada(DEZ, {pid:'a', nome:'Luz'}, 0), C.idContaGerada(DEZ, {pid:'a', nome:' LUZ '}, 0));
  confere('id serve de chave no banco (sem . # $ [ ] /)', true, /^[A-Za-z0-9_]+$/.test(C.idContaGerada('Março 2027', {pid:'a', nome:'Água/Luz.'}, 2)));
  confere('mudar a conta de Dezembro não mexe em Novembro (cada mês é uma conta separada)', 120.45,
    base.find(f=>f._key==='n1').valor);
}

// ═══════════════════════════════════════════════════════════════════════════
secao('5. Fechamento do mês');
function cenarioFechamento(){
  return {
    dados: {
      ganhos: [ {pid:'a', valor:1000, mes:OUT}, {pid:'b', valor:500, mes:OUT},
                {pid:'a', valor:2000, mes:NOV}, {pid:'b', valor:800.10, mes:NOV},
                {pid:'a', valor:300, mes:DEZ} ],
      gastos: [ {pid:'a', valor:300, mes:OUT}, {pid:'b', valor:650.25, mes:OUT},
                {pid:'a', valor:1500, mes:NOV} ],
      fixos:  [ {pid:'a', nome:'Luz', valor:120.45, mes:OUT, pago:true}, {pid:'a', nome:'Internet', valor:99.9, mes:OUT, pago:false} ],
    },
    caixa: { 'outubro-2026': { a:100, b:0 } },
  };
}
const aplica = (cx, plano) => { Object.entries(plano.caixas).forEach(([s, pp])=>{ cx[s] = { ...(cx[s]||{}), ...pp }; }); };
const leCx = cx => (pid, slug) => ((cx[slug]||{})[pid]) || 0;
{
  const { dados, caixa } = cenarioFechamento();
  const fechados = new Set();
  const p1 = C.calcFechamento(dados, OUT, ['a','b'], leCx(caixa), fechados);
  // a: 100 + 1000 − 300 − 120,45 = 679,55 ; b: 0 + 500 − 650,25 = −150,25
  confere('fechar Outubro: Novembro começa com A 679,55 e B −150,25 (negativo passa negativo)', {a:679.55, b:-150.25}, p1.caixas['novembro-2026']);
  confere('arquivo de Outubro: saldo do casal 529,30', 529.3, p1.historico['outubro-2026'].saldo);
  aplica(caixa, p1); fechados.add(OUT);
  const p2 = C.calcFechamento(dados, OUT, ['a','b'], leCx(caixa), fechados);
  confere('fechar Outubro de novo: nada muda (não dobra)', [false, {}], [p2.mudou, p2.caixas]);
  // duas pessoas fechando ao mesmo tempo = os dois gravam os mesmos valores
  const cxDois = {}; aplica(cxDois, p1); aplica(cxDois, p1);
  confere('duas pessoas fechando juntas gravam o mesmo valor (sem somar duas vezes)', p1.caixas['novembro-2026'], cxDois['novembro-2026']);

  // Fecha Novembro também (cadeia) e Dezembro está aberto
  const p3 = C.calcFechamento(dados, NOV, ['a','b'], leCx(caixa), fechados);
  // a: 679,55 + 2000 − 1500 = 1179,55 ; b: −150,25 + 800,10 = 649,85
  confere('fechar Novembro: Dezembro começa com A 1179,55 e B 649,85', {a:1179.55, b:649.85}, p3.caixas['dezembro-2026']);
  aplica(caixa, p3); fechados.add(NOV);

  // Depois de fechar, corrige um gasto de Outubro: 300 → 250 (A ganha 50 em Outubro, Novembro e Dezembro)
  dados.gastos[0].valor = 250;
  const p4 = C.calcFechamento(dados, OUT, ['a','b'], leCx(caixa), fechados);
  confere('corrigiu gasto de Outubro depois de fechar: avisa que mudou', true, p4.mudou);
  confere('… Novembro de A passa a começar com 729,55', 729.55, p4.caixas['novembro-2026'].a);
  confere('… e Dezembro de A com 1229,55 (Novembro já estava fechado)', 1229.55, p4.caixas['dezembro-2026'].a);
  confere('… B não muda', [undefined, undefined], [p4.caixas['novembro-2026'].b, (p4.caixas['dezembro-2026']||{}).b]);
  confere('… (antes: ficava a foto velha, Dezembro de A continuava 1179,55)', 1229.55, p4.caixas['dezembro-2026'].a, 1179.55);
  aplica(caixa, p4);
  confere('depois de atualizar, não acusa mais mudança', false, C.calcFechamento(dados, OUT, ['a','b'], leCx(caixa), fechados).mudou);

  // Se alguém digitou na mão o saldo inicial de Dezembro, a cadeia não passa por cima.
  caixa['dezembro-2026'].b = 700;                       // B disse que começou Dezembro com 700
  dados.ganhos[1].valor = 520;                          // e corrige uma entrada de Outubro (+20)
  const p5 = C.calcFechamento(dados, OUT, ['a','b'], leCx(caixa), fechados);
  confere('valor digitado na mão no mês seguinte fica (B: Novembro muda, Dezembro continua 700)', [-130.25, undefined],
    [p5.caixas['novembro-2026'].b, (p5.caixas['dezembro-2026']||{}).b]);

  // Mudar o saldo inicial de um mês fechado também passa para frente
  const { dados: d2, caixa: c2 } = cenarioFechamento();
  const f2 = new Set(); aplica(c2, C.calcFechamento(d2, OUT, ['a','b'], leCx(c2), f2)); f2.add(OUT);
  c2['outubro-2026'].a = 200;                            // A corrigiu: começou Outubro com 200, não 100
  const p6 = C.calcFechamento(d2, OUT, ['a','b'], leCx(c2), f2);
  confere('mudou o saldo inicial de Outubro: Novembro de A sobe 100', 779.55, p6.caixas['novembro-2026'].a);
  const p7 = C.calcFechamento({ganhos:[],gastos:[],fixos:[]}, DEZ, ['a'], ()=>0, new Set());
  confere('fechar mês vazio: passa 0 e guarda o arquivo', [{}, 0], [p7.caixas, p7.historico['dezembro-2026'].saldo]);
  confere('fechar Dezembro passa para Janeiro do ano seguinte', 'janeiro-2027', C.mesSeguinteSlug(DEZ));
}

// ═══════════════════════════════════════════════════════════════════════════
secao('6. Meta de gastos e limite por categoria');
confere('gastou 99,60 de 100: ainda não estourou', [false, 99, 0.4], (u=>[u.estourou, u.pct, u.sobra])(C.usoDoLimite(99.6, 100)));
confere('gastou 100 de 100: chegou no limite, não "estourou R$ 0,00"', [false, true, 100], (u=>[u.estourou, u.chegou, u.pct])(C.usoDoLimite(100, 100)));
confere('gastou 100,01 de 100: estourou R$ 0,01', [true, 0.01], (u=>[u.estourou, u.passou])(C.usoDoLimite(100.01, 100)));

// ═══════════════════════════════════════════════════════════════════════════
secao('7. A regra única do saldo (Saldo total, Reservado, Comprometido, Disponível)');
{
  const N = 'Dezembro 2026';
  const quatro = d => [d.saldoTotal, d.reservado, d.comprometido, d.disponivel];
  // Exemplo 1 do dono: 2.500 + 1.000 − 250 − 300 = 2.950
  const dados1 = { ganhos:[{pid:'w',valor:1000,mes:N}], gastos:[{pid:'w',valor:250,mes:N}],
    fixos:[{pid:'w',nome:'Aluguel',valor:300,pago:true,mes:N}] };
  const r1 = C.resumoMes(dados1, N, { pids:['w'], caixaDe:()=>2500 });
  confere('exemplo 1: 2.500 + 1.000 − 250 − 300 → saldo 2.950, disponível 2.950', [2950, 0, 0, 2950],
    quatro(C.calcDinheiro(r1, C.guardadoDe({}, null, ['w']))));
  const dados1b = { ...dados1, fixos: dados1.fixos.concat([{pid:'w',nome:'Luz',valor:200,pago:false,mes:N},
    {pid:'w',nome:'Academia',valor:90,pago:false,pausado:true,mes:N}]) };
  const r1b = C.resumoMes(dados1b, N, { pids:['w'], caixaDe:()=>2500 });
  confere('exemplo 1 com luz de 200 não paga (academia pulada não conta): disponível 2.750', [2950, 0, 200, 2750],
    quatro(C.calcDinheiro(r1b, 0)));
  // Exemplo 2: reserva 300 + espécie 100
  const res2 = { emergencia:{porPessoa:{w:300}}, especie:{porPessoa:{w:100}} };
  confere('exemplo 2: guardou 300 na reserva e 100 em espécie → saldo 2.950, disponível 2.350', [2950, 400, 200, 2350],
    quatro(C.calcDinheiro(r1b, C.guardadoDe(res2, null, ['w']))), 'se guardar fosse gasto: disponível 1.950');
  // Pagar a conta comprometida não muda o disponível
  const pago = { ...dados1b, fixos: dados1b.fixos.map(f=>f.nome==='Luz' ? {...f, pago:true} : f) };
  confere('pagar a luz que já estava comprometida: disponível continua 2.350', [2750, 400, 0, 2350],
    quatro(C.calcDinheiro(C.resumoMes(pago, N, { pids:['w'], caixaDe:()=>2500 }), C.guardadoDe(res2, null, ['w']))));
  // Exemplo 3: casal com cofrinho (80 sem dono)
  const dados3 = {
    ganhos:[{pid:'w',valor:2000,mes:N},{pid:'e',valor:1500,mes:N}],
    gastos:[{pid:'w',valor:400,mes:N},{pid:'e',valor:300,mes:N}],
    fixos:[{pid:'w',nome:'Conta W',valor:600,pago:true,mes:N},{pid:'e',nome:'Conta E',valor:200,pago:true,mes:N},
           {pid:'w',nome:'Aluguel da cadeira',valor:250,pago:false,mes:N}] };
  const caixa3 = { w:1000, e:500 };
  const res3 = { emergencia:{porPessoa:{w:300}} };
  const cofre3 = { alvo:1000, guardado:280, porPessoa:{w:150, e:50} };
  const de = pids => C.calcDinheiro(C.resumoMes(dados3, N, { pids, caixaPids: pids || ['w','e'], caixaDe:p=>caixa3[p] }),
    C.guardadoDe(res3, cofre3, pids));
  confere('exemplo 3, Walison: saldo 2.000, reservado 450, comprometido 250, disponível 1.300', [2000, 450, 250, 1300], quatro(de(['w'])));
  confere('exemplo 3, Esposa: saldo 1.500, reservado 50, disponível 1.450', [1500, 50, 0, 1450], quatro(de(['e'])));
  confere('exemplo 3, Todos: saldo 3.500, reservado 580 (com 80 sem dono), disponível 2.670', [3500, 580, 250, 2670], quatro(de(null)));
  // A chave para quando a reserva fica fora da conta
  confere('se guardar tirasse do saldo (chave GUARDAR_TIRA_DO_SALDO): saldo 2.550, disponível 2.350', [2550, 400, 200, 2350],
    quatro(C.calcDinheiro(r1b, 400, { guardarTiraDoSaldo:true })));
  confere('centavos: guardado 0,10 + 0,20 = 0,30 exatos', 0.3, C.guardadoDe({emergencia:{porPessoa:{w:0.1}}, especie:{porPessoa:{w:0.2}}}, null, null));
}

// ═══════════════════════════════════════════════════════════════════════════
console.log(linhas.join('\n'));
console.log(`\n${ok} certos, ${falhou} errados`);
process.exit(falhou ? 1 : 0);
