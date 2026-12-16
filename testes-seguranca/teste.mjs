import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { ref, get, set, update, push, remove, serverTimestamp, runTransaction } from 'firebase/database';
import fs from 'fs';

const env = await initializeTestEnvironment({
  projectId: 'demo-provifin',
  database: { rules: fs.readFileSync('database.rules.json','utf8'), host: '127.0.0.1', port: 9123 }
});
const DIA = 86400000, agora = Date.now();
const ANTIGA = 1796608971000;
let ok = 0, falhou = 0; const linhas = [];
async function t(nome, fn){ try{ await fn(); ok++; linhas.push('  ✅ '+nome); } catch(e){ falhou++; linhas.push('  ❌ '+nome+' → '+(e.message||e).split('\n')[0]); } }
const sec = (n)=>linhas.push('\n'+n);
const espera = ms => new Promise(r=>setTimeout(r,ms));
const ctx = (uid, prov='password') => env.authenticatedContext(uid, { firebase:{ sign_in_provider: prov } }).database();
const anon = uid => ctx(uid, 'anonymous');
const dono = ctx('dono-teste');

async function semear(){
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(async c => {
    const db = c.database();
    await set(ref(db), {
      grupos: {
        GRUPOA1234: { info:{ modo:'grupo', plano:'trial', criado: agora-5*DIA, validoAte: agora+20*DIA },
          acesso:{ alice:'p1', bia:'p2' }, membros:{ p1:{nome:'Alice'}, p2:{nome:'Bia'} },
          gastos:{ g1:{ pid:'p1', nome:'Mercado', valor:50, mes:'Dezembro 2026', ts:agora } },
          fixos:{ f1:{ pid:'p1', nome:'Luz', valor:100, pago:false } } },
        GRUPOB5678: { info:{ modo:'grupo', plano:'trial', criado: agora-5*DIA, validoAte: agora+20*DIA },
          acesso:{ bruno:'p1' }, membros:{ p1:{nome:'Bruno'} },
          ganhos:{ x1:{ pid:'p1', desc:'Salário', valor:5000 } } },
        CONVITE999: { info:{ modo:'grupo', plano:'trial', criado: agora-5*DIA, validoAte: agora+20*DIA },
          acesso:{ carla:'p1' }, membros:{ p1:{nome:'Carla'} }, convite:'K7P2QX' },
        VENCIDA001: { info:{ modo:'solo', plano:'trial', criado: ANTIGA+DIA, validoAte: agora-DIA },
          acesso:{ vera:'p1' }, membros:{ p1:{nome:'Vera'} }, gastos:{ v1:{ pid:'p1', nome:'Pão', valor:5 } } },
        ANTIGA0001: { info:{ modo:'grupo', plano:'trial', criado: ANTIGA-DIA, validoAte: agora-DIA },
          acesso:{ otto:'p1' }, membros:{ p1:{nome:'Otto'} } },
        VITAL00001: { info:{ modo:'grupo', plano:'vitalicio', criado: agora-40*DIA, validoAte: agora+90*365*DIA },
          acesso:{ vito:'p1' }, membros:{ p1:{nome:'Vito'} } }
      },
      usuarios: { alice:{grupo:'GRUPOA1234', perfil:'p1', email:'alice@teste'}, bruno:{grupo:'GRUPOB5678', perfil:'p1', email:'bruno@teste'} }
    });
  });
}
await semear();

sec('1. Usuário A tentando acessar dados do usuário B');
await t('Alice NÃO lê a conta do Bruno', ()=>assertFails(get(ref(ctx('alice'),'grupos/GRUPOB5678'))));
await t('Alice NÃO lê os ganhos do Bruno', ()=>assertFails(get(ref(ctx('alice'),'grupos/GRUPOB5678/ganhos'))));
await t('Alice NÃO grava gasto na conta do Bruno', ()=>assertFails(set(ref(ctx('alice'),'grupos/GRUPOB5678/gastos/z'), {pid:'p1',nome:'x',valor:1})));
await t('Alice NÃO apaga ganho do Bruno', ()=>assertFails(remove(ref(ctx('alice'),'grupos/GRUPOB5678/ganhos/x1'))));
await t('Alice NÃO lê o cadastro do Bruno (usuarios)', ()=>assertFails(get(ref(ctx('alice'),'usuarios/bruno'))));
await t('Alice NÃO muda o cadastro do Bruno', ()=>assertFails(set(ref(ctx('alice'),'usuarios/bruno/grupo'), 'GRUPOA1234')));
await t('Sem login NÃO lê nada', ()=>assertFails(get(ref(env.unauthenticatedContext().database(),'grupos/GRUPOA1234'))));
await t('Alice lê a própria conta', ()=>assertSucceeds(get(ref(ctx('alice'),'grupos/GRUPOA1234'))));
await t('Bia (mesma conta) lê e lança', ()=>assertSucceeds(set(ref(ctx('bia'),'grupos/GRUPOA1234/gastos/b1'), {pid:'p2',nome:'Lanche',valor:12})));

sec('2. Usuário tentando entrar em conta sem autorização');
await t('Entrar sem registrar tentativa: NEGADO', ()=>assertFails(set(ref(anon('zeca'),'grupos/GRUPOA1234/acesso/zeca'), '?')));
await t('Tentativa para outro código não vale: NEGADO', async()=>{
  await assertSucceeds(set(ref(anon('zeca'),'tentativas/zeca'), {ts:serverTimestamp(), cod:'OUTRO12345'}));
  await assertFails(set(ref(anon('zeca'),'grupos/GRUPOA1234/acesso/zeca'), '?'));
});
await t('2ª tentativa em menos de 3 s: NEGADA (limite)', ()=>assertFails(set(ref(anon('zeca'),'tentativas/zeca'), {ts:serverTimestamp(), cod:'GRUPOA1234'})));
await t('Apagar a própria tentativa para burlar o limite: NEGADO', ()=>assertFails(remove(ref(anon('zeca'),'tentativas/zeca'))));
await t('Hora falsa na tentativa: NEGADA', async()=>{ await espera(3100); await assertFails(set(ref(anon('zeca'),'tentativas/zeca'), {ts: Date.now()-999999, cod:'GRUPOA1234'})); });
await t('Escrever tentativa de outra pessoa: NEGADO', ()=>assertFails(set(ref(anon('zeca'),'tentativas/alice'), {ts:serverTimestamp(), cod:'GRUPOA1234'})));
await t('Conta com convite + convite ERRADO: NEGADO', async()=>{
  await espera(3100);
  await assertSucceeds(set(ref(anon('zeca'),'tentativas/zeca'), {ts:serverTimestamp(), cod:'CONVITE999', conv:'ERRADO'}));
  await assertFails(set(ref(anon('zeca'),'grupos/CONVITE999/acesso/zeca'), '?'));
});
await t('Conta com convite + SEM convite: NEGADO', async()=>{
  await espera(3100);
  await assertSucceeds(set(ref(anon('zeca'),'tentativas/zeca'), {ts:serverTimestamp(), cod:'CONVITE999'}));
  await assertFails(set(ref(anon('zeca'),'grupos/CONVITE999/acesso/zeca'), '?'));
});
await t('Conta com convite + convite CERTO: entra', async()=>{
  await espera(3100);
  await assertSucceeds(set(ref(anon('dani'),'tentativas/dani'), {ts:serverTimestamp(), cod:'CONVITE999', conv:'K7P2QX'}));
  await assertSucceeds(set(ref(anon('dani'),'grupos/CONVITE999/acesso/dani'), '?'));
  await assertSucceeds(get(ref(anon('dani'),'grupos/CONVITE999/membros')));
});
await t('Conta antiga sem convite + código certo: entra (compatível)', async()=>{
  await assertSucceeds(set(ref(anon('edu'),'tentativas/edu'), {ts:serverTimestamp(), cod:'GRUPOA1234'}));
  await assertSucceeds(set(ref(anon('edu'),'grupos/GRUPOA1234/acesso/edu'), '?'));
});
await t('Código que não existe: NEGADO', async()=>{
  await assertSucceeds(set(ref(anon('fabi'),'tentativas/fabi'), {ts:serverTimestamp(), cod:'NAOEXISTE1'}));
  await assertFails(set(ref(anon('fabi'),'grupos/NAOEXISTE1/acesso/fabi'), '?'));
});
await t('Pôr OUTRA pessoa na lista de acesso: NEGADO', ()=>assertFails(set(ref(ctx('alice'),'grupos/GRUPOA1234/acesso/intruso'), 'p1')));

sec('2b. Remover perfil tira o acesso');
await t('Tirar o acesso da Bia sem remover o perfil dela: NEGADO', ()=>assertFails(remove(ref(ctx('alice'),'grupos/GRUPOA1234/acesso/bia'))));
await t('Remover perfil p2 + acesso da Bia + convite novo (junto): OK', ()=>assertSucceeds(update(ref(ctx('alice'),'grupos/GRUPOA1234'), {'membros/p2':null, 'acesso/bia':null, convite:'NOVO77'})));
await t('Bia removida NÃO lê mais a conta', ()=>assertFails(get(ref(ctx('bia'),'grupos/GRUPOA1234'))));
await t('Bia removida NÃO volta com o código antigo (sem convite)', async()=>{
  await assertSucceeds(set(ref(ctx('bia'),'tentativas/bia'), {ts:serverTimestamp(), cod:'GRUPOA1234'}));
  await assertFails(set(ref(ctx('bia'),'grupos/GRUPOA1234/acesso/bia'), '?'));
});

sec('7. Usuário comum tentando operações de administrador');
await t('Mudar o plano: NEGADO', ()=>assertFails(set(ref(ctx('alice'),'grupos/GRUPOA1234/info/plano'), 'vitalicio')));
await t('Mudar a validade: NEGADO', ()=>assertFails(set(ref(ctx('alice'),'grupos/GRUPOA1234/info/validoAte'), agora+999*DIA)));
await t('Mudar a data de criação (virar "conta antiga"): NEGADO', ()=>assertFails(set(ref(ctx('alice'),'grupos/GRUPOA1234/info/criado'), 1)));
await t('Apagar a data de criação: NEGADO', ()=>assertFails(remove(ref(ctx('alice'),'grupos/GRUPOA1234/info/criado'))));
await t('Marcar como pago (pagoEm): NEGADO', ()=>assertFails(set(ref(ctx('alice'),'grupos/GRUPOA1234/info/pagoEm'), agora)));
await t('Aumentar o limite de pessoas: NEGADO', ()=>assertFails(set(ref(ctx('alice'),'grupos/GRUPOA1234/info/limitePessoas'), 99)));
await t('Apagar o info inteiro: NEGADO', ()=>assertFails(remove(ref(ctx('alice'),'grupos/GRUPOA1234/info'))));
await t('Ler todas as contas: NEGADO', ()=>assertFails(get(ref(ctx('alice'),'grupos'))));
await t('Ler todos os usuários: NEGADO', ()=>assertFails(get(ref(ctx('alice'),'usuarios'))));
await t('Ler as tentativas: NEGADO', ()=>assertFails(get(ref(ctx('alice'),'tentativas'))));
await t('Criar conta já com data antiga: NEGADO', ()=>assertFails(set(ref(ctx('nova'),'grupos/NOVA000001/info'), {modo:'solo', plano:'trial', criado:1, validoAte:agora+30*DIA})));
await t('Criar conta já paga/vitalícia: NEGADO', ()=>assertFails(set(ref(ctx('nova'),'grupos/NOVA000001/info'), {modo:'solo', plano:'vitalicio', criado:agora, validoAte:agora+30*DIA})));
await t('Criar conta com teste de 1 ano: NEGADO', ()=>assertFails(set(ref(ctx('nova'),'grupos/NOVA000001/info'), {modo:'solo', plano:'trial', criado:agora, validoAte:agora+365*DIA})));
await t('Criar conta pelo login automático (anônimo): NEGADO', ()=>assertFails(set(ref(anon('nova2'),'grupos/NOVA000002/info'), {modo:'solo', plano:'trial', criado:agora, validoAte:agora+30*DIA})));
await t('Criar conta certa (teste 30 dias, e-mail): OK', ()=>assertSucceeds(set(ref(ctx('nova'),'grupos/NOVA000001/info'), {modo:'solo', plano:'trial', criado:agora, validoAte:agora+30*DIA})));
await t('Criar por cima de conta que já existe: NEGADO', ()=>assertFails(set(ref(ctx('nova'),'grupos/GRUPOB5678/info'), {modo:'solo', plano:'trial', criado:agora, validoAte:agora+30*DIA})));
await t('Integrante muda campo comum do info (ultimoAcesso): OK', ()=>assertSucceeds(set(ref(ctx('alice'),'grupos/GRUPOA1234/info/ultimoAcesso'), agora)));
await t('Dono lê todas as contas', ()=>assertSucceeds(get(ref(dono,'grupos'))));
await t('Dono libera "Pagou" (plano + pagoEm)', ()=>assertSucceeds(update(ref(dono,'grupos/VENCIDA001/info'), {plano:'vitalicio', validoAte:agora+99*365*DIA, pagoEm:agora})));
await t('Dono volta a conta para vencida (para os próximos testes)', ()=>assertSucceeds(set(ref(dono,'grupos/VENCIDA001/info'), {modo:'solo', plano:'trial', criado:ANTIGA+DIA, validoAte:agora-DIA})));

sec('Pagamento: sem plano em dia não lança');
await t('Conta vencida: lançar gasto novo NEGADO', ()=>assertFails(set(ref(ctx('vera'),'grupos/VENCIDA001/gastos/n1'), {pid:'p1',nome:'x',valor:1})));
await t('Conta vencida: corrigir lançamento existente OK', ()=>assertSucceeds(set(ref(ctx('vera'),'grupos/VENCIDA001/gastos/v1/valor'), 6)));
await t('Conta vencida: apagar lançamento OK', ()=>assertSucceeds(remove(ref(ctx('vera'),'grupos/VENCIDA001/gastos/v1'))));
await t('Conta vencida: continua vendo tudo', ()=>assertSucceeds(get(ref(ctx('vera'),'grupos/VENCIDA001'))));
await t('Conta antiga (antes de 06/12) vencida: lança normal', ()=>assertSucceeds(set(ref(ctx('otto'),'grupos/ANTIGA0001/gastos/n1'), {pid:'p1',nome:'x',valor:1})));
await t('Conta vitalícia: lança normal', ()=>assertSucceeds(set(ref(ctx('vito'),'grupos/VITAL00001/ganhos/n1'), {pid:'p1',desc:'x',valor:1})));

sec('Formato dos dados');
await t('Valor como texto: NEGADO', ()=>assertFails(set(ref(ctx('alice'),'grupos/GRUPOA1234/gastos/q1'), {pid:'p1',nome:'x',valor:'100'})));
await t('Valor negativo: NEGADO', ()=>assertFails(set(ref(ctx('alice'),'grupos/GRUPOA1234/gastos/q1'), {pid:'p1',nome:'x',valor:-5})));
await t('Descrição gigante: NEGADA', ()=>assertFails(set(ref(ctx('alice'),'grupos/GRUPOA1234/gastos/q1'), {pid:'p1',nome:'x'.repeat(5000),valor:5})));
await t('Marcar conta como paga (só o campo pago): OK', ()=>assertSucceeds(update(ref(ctx('alice'),'grupos/GRUPOA1234'), {'fixos/f1/pago': true})));
await t('Criar contas do mês em lote (update no nó fixos): OK', ()=>assertSucceeds(update(ref(ctx('alice'),'grupos/GRUPOA1234/fixos'), {f2:{pid:'p1',nome:'Água',valor:80,pago:false}, f3:{pid:'p1',nome:'Net',valor:99,pago:false}})));

sec('Gravações dos cálculos de dinheiro (17/12/2026)');
await t('Conta do mês gerada com id fixo (transação "cria se não existir"): OK', ()=>assertSucceeds(
  runTransaction(ref(ctx('alice'),'grupos/GRUPOA1234/fixos/rec_24323_abc'), cur => cur == null ? {pid:'p1',nome:'Luz',valor:120.45,pago:false,mes:'Dezembro 2026',ts:agora} : undefined)));
await t('Mesma conta gerada de novo por outro aparelho: não duplica nem regrava', async()=>{
  // outro aparelho da conta tentando gerar a mesma conta
  const r = await runTransaction(ref(ctx('alice'),'grupos/GRUPOA1234/fixos/rec_24323_abc'), cur => cur == null ? {pid:'p1',nome:'Luz',valor:1,pago:false} : undefined);
  const v = (await get(ref(ctx('alice'),'grupos/GRUPOA1234/fixos/rec_24323_abc'))).val();
  if(r.committed || v.valor !== 120.45) throw new Error('regravou: '+JSON.stringify(v));
});
await t('Conta vencida: gerar conta do mês NEGADO (tenta de novo depois de pagar)', ()=>assertFails(
  runTransaction(ref(ctx('vera'),'grupos/VENCIDA001/fixos/rec_24323_xyz'), cur => cur == null ? {pid:'p1',nome:'Luz',valor:10,pago:false} : undefined)));
await t('Marcar o mês como gerado (info/fixosGenMes): OK', ()=>assertSucceeds(set(ref(ctx('alice'),'grupos/GRUPOA1234/info/fixosGenMes'), 'Dezembro 2026')));
await t('Fechar o mês numa gravação só (saldos iniciais + arquivo do mês): OK', ()=>assertSucceeds(update(ref(ctx('alice'),'grupos/GRUPOA1234'), {
  'caixa/janeiro-2027/p1': 679.55, 'caixa/janeiro-2027/p2': -150.25,
  'historico/dezembro-2026': {mes:'Dezembro 2026', ts:agora, totalGanho:1500, totalGastoDiario:950.25, totalFixo:120.45, totalCaixa:100, totalGasto:1070.7, saldo:529.3, categorias:{}} })));
await t('Marcar conta paga regravando dono/mês/nome/valor: OK', ()=>assertSucceeds(update(ref(ctx('alice'),'grupos/GRUPOA1234/fixos/f1'), {pago:true, pid:'p1', mes:'Dezembro 2026', nome:'Luz', valor:100})));
await t('Editar parcela e passar nome/dia para as próximas (update no nó fixos): OK', ()=>assertSucceeds(update(ref(ctx('alice'),'grupos/GRUPOA1234/fixos'), {
  'f1/nome':'Luz nova', 'f1/dia':15, 'f1/pid':'p1', 'f1/mes':'Dezembro 2026', 'rec_24323_abc/dia':15 })));
await t('Corrigir lançamento regravando dono e mês: OK', ()=>assertSucceeds(update(ref(ctx('alice'),'grupos/GRUPOA1234/gastos/g1'), {nome:'Mercado', valor:55.3, pid:'p1', mes:'Dezembro 2026', ts:agora})));

sec('6. Dois integrantes alterando ao mesmo tempo');
await t('Alice e Edu lançam 20 gastos cada, juntos: os 40 ficam salvos', async()=>{
  const a = ctx('alice'), e = anon('edu');
  await set(ref(e,'grupos/GRUPOA1234/acesso/edu'), 'p3');
  await Promise.all([...Array(20)].flatMap((_,i)=>[
    push(ref(a,'grupos/GRUPOA1234/gastos'), {pid:'p1',nome:'A'+i,valor:i+1}),
    push(ref(e,'grupos/GRUPOA1234/gastos'), {pid:'p3',nome:'E'+i,valor:i+1})]));
  const g = (await get(ref(a,'grupos/GRUPOA1234/gastos'))).val();
  const n = Object.values(g).filter(x=>/^[AE]\d+$/.test(x.nome)).length;
  if(n !== 40) throw new Error('salvou '+n+' de 40');
});
await t('Os dois marcam/desmarcam a mesma conta ao mesmo tempo: fica um valor válido, sem duplicar', async()=>{
  const a = ctx('alice'), e = anon('edu');
  await Promise.all([update(ref(a,'grupos/GRUPOA1234'),{'fixos/f1/pago':true}), update(ref(e,'grupos/GRUPOA1234'),{'fixos/f1/pago':false})]);
  const f = (await get(ref(a,'grupos/GRUPOA1234/fixos'))).val();
  if(typeof f.f1.pago !== 'boolean' || Object.values(f).filter(x=>x.nome==='Luz').length !== 1) throw new Error(JSON.stringify(f.f1));
});

console.log(linhas.join('\n'));
console.log(`\nResultado: ${ok} passaram, ${falhou} falharam`);
await env.cleanup();
process.exit(falhou ? 1 : 0);
