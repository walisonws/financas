# Moevo (antes "Provifin" e "Grana Pro") — anotações do projeto

App de finanças do casal (PWA). Nome desde 18/12/2026: **Moevo — Finanças com propósito** (de 07/12 a 18/12/2026 foi "Provifin"). Site: https://walisonws.github.io/financas/
Repositório: walisonws/financas. Fazer push na `main` publica no GitHub Pages (leva ~1 min).

## Estrutura
- `index.html` — o app inteiro (HTML + CSS + JS num arquivo só, `<script type="module">`).
- `admin.html` — painel de administração (planos/assinaturas).
- `prototipo/` — protótipo do visual, com dados de exemplo (separado do app).
- `sw.js` — service worker. Abre na hora com a cópia guardada no celular (Firebase SDK e Chart.js também ficam guardados)
  e baixa a versão nova por trás; quando chega, aparece "Nova versão — toque para atualizar". Se mudar a lista de
  arquivos guardados, trocar o nome do `CACHE`.
- Ao abrir, o app mostra os últimos dados guardados no aparelho (`grana_cache_{codigo}` no localStorage, `guardarCache`/
  `lerCacheDados`) e o banco atualiza logo depois. Sair da conta apaga essa cópia (`limparCacheDados`).
- `docs/` — designs e planos antigos.
- `.github/workflows/acordar-banco-studio.yml` — **não é do Grana Pro**: só hospeda o despertador do
  banco do site Studio Lady's (projeto separado, anotações em `Documents\StudioLadys`). Não mexer ao trabalhar no app.

## Marca Moevo (desde 18/12/2026)
- Nome **Moevo** (moeda + evolução), lema **Finanças com propósito**. O dono escolheu o "Esboço 1 — Roxo que sobe"
  entre 3 (design em `docs/superpowers/specs/2026-12-18-marca-moevo-design.md`).
- Ícone `icon.svg`: "M" cujo último traço sobe como seta até a moeda dourada (`#F2C94C`, aro `#C99A1C`), fundo
  `#2A1658 → #5B3BE0`. PNGs (192/512 com cantos transparentes; 180 e maskable quadrados cheios, maskable com o desenho
  em 78%), `favicon.ico` (16/32/48, traço mais grosso) e `og-image.png` (ícone + "Moevo" + lema) saem dele pelo Chrome
  headless + Pillow.
- Cores (variáveis no topo do CSS): noite `#170C2C`, ameixa `#241745`, violeta `#301B60`, lavanda `#B7A5F1`,
  ouro `#F2C94C`, gelo `#F6F4FF`. Botões: `#4E30C4 → #7356EC`. Topo do app escuro nos dois temas. (Os dourados fixos
  do Modo Jogo continuam `#E3C13C`.)
- Fontes: **Sora** (nome, títulos, `--fonte-marca`) e **Inter** (números e texto).
- Painel (`admin.html`) também se chama "Painel Moevo". `sw.js`: `CACHE = 'moevo-v1'`.
- **Aviso da troca de nome** (`avisarNomeNovo`, janela `modal-nome-novo`): quem já usava vê uma vez por aparelho
  "O Provifin agora se chama Moevo" (`grana_aviso_moevo`, fica no aparelho ao sair). Conta com `info.criado` de
  18/12/2026 em diante não vê.
- iPhone: quem já instalou só vê o ícone/nome novos depois de apagar e adicionar de novo à tela de início. Android troca sozinho (pode levar dias).
- Ainda com "Provifin" (para depois): vídeo dos Reels (`video/entrega/Provifin-reels.mp4`) e `marca/guia-da-marca.html`.
- Logo antiga do dono guardada em `marca/provifin-logo-original.jpg` (não apagar). A chave `provifin_auto_atualizou`
  (sessionStorage) ficou com o nome antigo de propósito.
- Chaves do aparelho continuam `grana_*`/`granapro_tema` (não trocar: perderia o login e o tema de quem já usa).

## Login e segurança (desde dez/2026)
- Cada pessoa entra com **e-mail e senha** (Firebase Auth). `usuarios/{uid}` = `{grupo, perfil, nome, modo, email}`.
- `grupos/{codigo}/acesso/{uid}` = perfil. Só quem está aqui lê/grava a conta (as regras exigem).
- **Quem já usava não cria e-mail** (decisão do dono): com o código salvo no aparelho, o app faz login
  automático (Firebase "Anônimo") e liga o aparelho à conta. Quem trocou de celular usa "Entrar com meu código".
- **Conta nova só com e-mail e senha** (as regras barram `auth.provider === 'anonymous'` criando `info`).
- Provedores ligados no Firebase: E-mail/senha e Anônimo. O projeto abre na conta Google `/u/0/` do Chrome.
- **Regras do banco**: o texto fica em `admin.html` (`REGRAS`, com `ADMIN_UID`). O dono copia pelo painel e cola no
  Firebase. Plano/validade só o dono muda; conta nova só nasce `trial` de até 32 dias. Se mudar onde o app grava,
  conferir se as regras deixam.
- Painel (`admin.html`): login do dono, clientes, **duplicadas** (mesmo nome de pessoa) e **paradas** (sem uso e sem pagar).
  Último uso = `info.ultimoAcesso` (o app grava 1x por dia) ou o lançamento mais novo.

## Banco (Firebase Realtime Database 10.12.0)
Tudo fica em `grupos/{codigo}/`:
- `info` — `modo`, `plano` (texto da assinatura: **nunca gravar objeto aqui**, já apagou o Pro uma vez), `validoAte`, `fixosGenMes`, `ultimoAcesso`.
- `membros/{pid}` — `{nome, cor}`.
- `ganhos`, `gastos` — `{pid, desc/nome, valor, cat, mes, ts}`. `mes` é texto tipo "Dezembro 2026".
- `fixos` — contas do mês `{pid, nome, valor, dia, pago, mes, cat, parc?}` (parc = compra parcelada).
- `cofrinho` — por pessoa, com histórico.
- `reservas/{emergencia|especie}/porPessoa/{pid}` — reserva de emergência e dinheiro em espécie; histórico em `reservasMovs`.
- `planoDia/{pid}` — meta do dia: `{modo:'dia', metaDia, gastoDiaFixo, guardarPct, dias}` ou `{modo:'mes', metaEntrada, gastoDia, guardarPct, dias}`.

## Funções úteis no código
`filtrarMes`, `_somaV`, `normalizarTxt`, `getAllCats()` (CAT_INFO + categorias criadas), `fmt`, `esc`, `showToast`,
`fixoPausado`, `ehMesAtualAtivo`, `parseBR`, `planoDe`, `calcDia`, `diasTrabMes`, `diasDoMes`.
Funções chamadas em `onclick` precisam de `window.nome = ...` (o script é módulo).
Categorias automáticas pela descrição: `CAT_KEYWORDS` (a primeira que bate ganha; "Trabalho" vem primeiro).

## O que já existe (melhorias feitas)
- Categorias com emoji e cor, criar/renomear/apagar, sugestão ao digitar; limite por categoria.
- Tema claro/escuro; visual roxo. Seletor "Nós dois / cada um" em todas as telas.
- Cofrinho por pessoa com histórico.
- Contas fixas: não somem na virada do mês, revisar contas do mês, atrasadas no aviso, compras parceladas.
- Previsão do mês, comparação com o mês passado, busca de lançamentos, exportar planilha.
- Resumo: melhores dias da semana (`renderDiasSemana`).
- Plano do dia: fechar o dia, meta de hoje, pode gastar hoje, guardar %. Meta digitada **por mês ou por dia**.
- Categoria ✂️ Trabalho (lâmina, henna, pigmento, aluguel da cadeira...) + cartão **Lucro do trabalho**
  (contas do trabalho só entram no lucro quando pagas; as não pagas aparecem como "falta pagar").
- **Livre das dívidas** (aba Contas, `renderCompromisso`): quanto já pagou/falta das parcelas, quando fica livre,
  mês passado x este mês, próximas compras que acabam. Comemora por ~2 meses depois da última parcela.
- **Reservas** (Início, `renderReservas`): 🛟 reserva de emergência e 💵 dinheiro em espécie, cada pessoa a sua.
  Ao fechar o dia, o "guardar X%" pergunta o destino (reserva, espécie ou o cofrinho, se houver) e lembra a escolha.
- **Histórico sempre atualizado** (desde 09/12/2026): `resumoDoMes`/`cardsHistorico` calculam cada mês direto dos
  lançamentos (todo mês com lançamento aparece sozinho; corrigir um lançamento antigo muda o card). `historico/` (arquivo)
  só vale para mês sem lançamentos. A comparação "a mais/menos que Novembro" da home também é ao vivo.
  O botão "Fechar mês e passar o saldo" (`fecharMes`) agora serve só para levar o saldo final ao mês seguinte.
- **Lançamentos dia a dia** (14/12/2026): listas de movimentações separadas por dia com o total do dia (`htmlPorDia`).
  Histórico › Movimentações tem **Mês** e **Últimos 7 dias** (faixa com barras de cada dia, `htmlFaixaSemana`; pega os
  7 dias até hoje mesmo virando o mês).
- **Melhorias de 14/12/2026** (dados em `grupos/{codigo}/lembretes/{pid}`, listener `_lemb`, `meuLemb()`):
  - Configurações › Lembretes: **lembrete diário** e **DAS** vão para a agenda do celular (`abrirAgenda`: iPhone = arquivo
    .ics, Android = Google Agenda). Sem servidor de notificação.
  - **DAS do MEI** (`renderDAS`): aviso na home 5 dias antes; "Paguei" lança gasto "DAS MEI" (Trabalho) e marca `dasPagos/AAAA-MM`.
  - **Resumo da semana** (`renderSemanaCard`): segunda e terça, semana passada seg–dom; ✕ esconde até a próxima semana (localStorage).
  - **Comece por aqui** (`renderGuia`): conta com menos de 45 dias; 4 passos; some sozinho ao terminar (`guiaFim`).
  - **Cartão** (`renderCartao`, aba Contas): fecha/vence → prazo comprando hoje e melhor dia (= dia do fechamento).
  - **Qual quitar primeiro** (`htmlOrdemQuitar`, dentro do Livre das dívidas): compra com menos para quitar primeiro.
  - **Limite de pessoas**: `LIMITE_PESSOAS = 4` (Casal/Família); `info.limitePessoas` muda por conta. Só o app confere (as regras não).
- **Gastinhos que somam**: mesma descrição 4x+ no mês, média ≤ R$ 80, total ≥ R$ 60; aviso ao lançar.
- **Aba Lançamentos** (16/12/2026, etapa 2; a seção continua com id `sec-historico`, `renderLanc`): extrato único com
  busca, Mês / Últimos 7 dias e filtros Tudo / Entradas / Gastos / 🔁 Repetidos / Por nome (`htmlGruposGastos`).
  Abas de baixo: Início(0), Lançamentos(1), Contas(2), Resumo(3). "Ver todos" da home e o cartão "Gastos que se repetem"
  abrem a aba (`abrirLancamentos(tipo)`; `abrirGastosMes` virou atalho). Saíram: lista expandida da home, modal Gastos do
  mês e Histórico › Movimentações. A **evolução mês a mês** (`#hist-evolucao`, `renderHistorico`) fica no fim do Resumo.
  Arrastar nos avisos ou nos filtros não troca de aba. Botões Recebi/Gastei ficam no topo da home (14/12).
- **Início novo (17/12/2026, redesign aprovado)**: ordem = **cartão do saldo** (Saldo total, 👁 olho, comparação com o mês
  passado **até o mesmo dia** `comparacaoMesPassado`, Entrou/Saiu, Recebi/Gastei dentro do cartão, selo 🔥 da jornada) →
  cartão do jogo (Modo Jogo) → **avisos** (`#avisos-trilho`) → **Resumo do mês** (Entrou/Saiu/Sobrou, saldo inicial,
  Comprometido) → **Disponível para gastar** (`renderDisponivel`: barra Comprometido · Reservado · Disponível, "Como calcula?";
  dentro dele os cartões Hoje de cada pessoa e o plano do dia/fechar o dia) → **Próximas contas** (`renderProximasContas`,
  até 3, atrasadas primeiro) → **gráfico do mês** → **Renda do mês** (`renderRendaMes`: barra cheia = já entrou, listrada =
  estimativa, risquinhos = média e meta) → **Metas e guardado** (meta de gastos, limites ≥70% `renderMetasLimites`,
  `renderReservas`) → cofrinho → **Últimas movimentações** por dia. Os 4 números (Saldo total/Reservado/Comprometido/
  Disponível) vêm **só** de `dinheiroDaTela`. O "vence em breve" saiu do aviso (virou Próximas contas); conta atrasada
  continua como aviso vermelho. Saldo troca de uma vez (`trocarSaldo`, sem contagem) com selo "−R$ 25"; lançamento novo
  entra deslizando (`tx-novo`); barras animadas com `data-w` (`animarBarras`); esqueleto no formato novo; tudo respeita
  `prefers-reduced-motion`.
- **Avisos em 4 tons** (`htmlAviso`: alerta vermelho, atenção laranja, bom verde, info lavanda). Os inteligentes
  (`avisosInteligentes`/`renderAvisosInteligentes`, em `#avisos-inteligentes`) só usam dados reais: saldo no vermelho,
  limite de categoria ≥70%, meta de gastos ≥70%, gastos do dia a dia x mês passado até o mesmo dia (a partir do dia 5),
  contas a pagar x o que entrou, parcelas dos próximos meses. No máximo 5 avisos no trilho (vermelho sempre entra).
  O "perto da meta do mês" não vira aviso (está no cartão Renda do mês).
- **Olho (`grana_ocultar`)**: `alternarOlho()` esconde os valores (todo "R$ 123" vira "R$ ••••" por um MutationObserver em
  `#app-content`; os gráficos ficam sem números). É do aparelho: `limparDadosConta` mantém `grana_ocultar`, como `grana_jogo`.
- **Gráficos com um estilo só**: `estiloGrafico()` lê as cores do tema (`--c-in` verde = entrou, `--c-out` coral = saiu,
  `--c-saldo` violeta = saldo, `--c-ref` cinza tracejado = mês passado, `--grid`, `--tip-bg`...), então o claro e o escuro
  ficam legíveis e `setTema` redesenha. `opcoesGrafico` (eixo curto "R$ 1,5 mil", valor ao tocar) e `mkGrafico` (atualiza
  no lugar). `renderGraficoMes` = "Saldo dia a dia" x mês passado ou "Entrou × saiu" por semana (Início e Resumo), com
  "Ver em números". A série vem de `serieDoMes` (cada lançamento no seu dia, a conta é `resumoMes`; o último ponto = Saldo
  total). Chart.js continua baixando só ao desenhar (`carregarChartJs`).
- **Resumo arrumado (16/12/2026, etapa 3; nomes iguais ao Início em 17/12)**: Entrou/Saiu/Sobrou → cartão "De onde veio e para onde foi" (saldo inicial,
  entradas, gastos do dia a dia, contas pagas, **Saldo total** de `dinheiroDaTela`, Comprometido) → gráfico do mês → "Cada um" (só em Todos com 2+ pessoas) →
  "Para onde foi o dinheiro" (barras em ordem; `renderPizzaChart` não desenha mais pizza) → limites/meta → Fechar mês →
  Mês a mês (Entrou × saiu dos últimos 6 meses, balão com o que sobrou, `renderMesAMes`; segue o seletor do topo,
  `cardsHistorico` passa `pids`). Cartões de cada mês: Entrou/Saiu/Sobrou; "Saldo total" só quando é diferente do Sobrou. O seletor Eu/Todos do
  Resumo foi escondido (o do topo já escolhe); os quadros antigos `.metrics-row` ficam escondidos só porque o JS ainda
  escreve neles. Títulos pequenos (`card-title`, `section-titulo`, `sec-mini`, `ins-t`, `res-h`) têm um estilo só.
- **Jornada / jogo (15/12/2026, versão pequena)**: selo 🔥 no cartão do saldo (desde 17/12; `renderJornadaChip`) abre o modal
  `modal-jornada` (`renderJornada`). **Sequência** (`sequenciaDe`): dia com qualquer lançamento conta; dia de folga do plano
  (`planoDe(pid).dias`) e hoje não quebram; a cada 7 seguidos ganha 1 proteção (até 2) que salva um dia esquecido.
  **12 medalhas** (`MEDALHAS`, `medalhasCalculadas`) saem dos lançamentos; as ganhas ficam gravadas em
  `grupos/{codigo}/jornada/{pid}/{id} = ts` (`conferirMedalhas`, só de quem usa o app) e comemoram com aviso.
  **Chefões**: no Livre das dívidas cada compra parcelada tem barra de vida (parcelas que faltam). Backup de antes: ver Backups.
- **Modo Jogo (15/12/2026)**: cada aparelho escolhe 🙂 Simples (padrão) ou 🎮 Jogo (`localStorage grana_jogo`, `modoJogo()`);
  pergunta uma vez na home (`modal-escolha-jogo`, `pedirEscolhaJogo`) e troca em Configurações › Jeito do app. No Jogo, o
  botão 🔥 vira o cartão `#jogo-card` (`renderJogoCard`): porquinho com acessório do nível, barra de XP (`xpDe`, `NIVEIS`),
  fala do mascote, missões da semana (`missoesDe`: anotar dias, meta do dia ou semana no verde, segurar o gastinho que mais
  repete). Jornada ganha mapa de níveis; confete (`soltarConfete`) ao fechar o dia, medalha nova e subir de nível; chefões
  com monstros variados. Nada novo no banco além de `jornada/`.
- **Janelas** (15/12/2026): arrastar para baixo fecha qualquer janela que fecha tocando fora (usa o próprio onclick do fundo).
  Conta fixa: categoria recolhida ("Trocar ▾") e sugerida pelo nome (`catPorPalavra`), igual ao Gastei.
- **Nível do mês pela renda (15/12/2026)**: o nível do Modo Jogo é da **temporada do mês** (recomeça dia 1). Cada pessoa diz
  quanto ganha por mês (`rendaJogo/{pid} = {renda, puxar}`, janela `modal-desafio`, `abrirDesafio`); sem isso o app estima pela
  média dos últimos 3 meses (`rendaEstimadaDe`). Desafio = renda + 10/15/25% (`desafioDe`). O cartão do jogo fica logo abaixo do saldo do mês.
- **XP por ação (16/12/2026, substitui o XP pela renda)**: o valor que entra não dá XP. `xpDe` (calculado na hora, nada novo no
  banco; valores em `XP_ACAO`): dia anotado +10, meta do dia batida +10 (só dia de trabalho, meta = `metaDiaDe`), cada 7 seguidos
  +20 (`sequenciaDe(...).seteEm`), missão da semana +25 (até 3; semanas com algum dia no mês), guardou na semana +15 (líquido de
  `reservasMovs` + `cofrinhoMovs`, `_guardouLiquido`), contas em dia +40 (só com 1+ conta fixa no mês, sem as pausadas, e
  nenhuma atrasada agora; sem conta fixa = 0), bateu o desafio +100.
  Níveis: Aprendiz 0 · Organizado 100 · Focado 250 · Guardião 400 · Estrategista 550 · Mestre 750 · Lenda 950.
  Contra trapaça (`_valeXp`): só lançamento feito no dia ou no seguinte (`criadoEm`, antigos usam `ts`), sem data futura; no Modo
  Jogo o atrasado também não segura o 🔥 (`sequenciaDe(pid, estrito)`; o Simples segue igual). Meta abaixo da metade do que
  costuma fazer por dia não dá XP. "Segurar gasto" e "semana no verde" pedem gastos em 3+ dias e só valem quando a semana acaba;
  medalha Mês no verde pede gastos em 8+ dias. Confete de nível: maior nível comemorado em `grana_nivelmax_{grupo}_{pid}_{mês}`.
- **Cartão Hoje clicável (15/12/2026)**: na home (Todos, 2+ pessoas) tocar no cartão de uma pessoa abre `modal-pessoa`
  (`abrirEntradasPessoa`) com hoje/mês/nº e as entradas do mês dia a dia. No próprio: corrigir cada valor e fechar/corrigir o dia.
- **Revisão (15/12/2026)**: saldo da home sem animação de contagem (mostrava valores intermediários); cópia do aparelho
  gravada ao sair da tela (`_gravarCacheAgora`) e, ao abrir, só trocada quando ganhos, gastos, fixos e caixa chegaram
  (`_receberDados`). "Pode gastar hoje" virou **Limite planejado**; com saldo do mês negativo ou conta atrasada vira aviso
  "Segure os gastos". Banner de instalar reserva espaço no fim da rolagem (`--banner-espaco`). "Ver todos (N)" = total do mês.
- **Oferta (15/12/2026)**: **pagamento único de R$ 67** (acesso para sempre), depois dos 30 dias grátis. Por enquanto
  **só pelo WhatsApp** (`LINK_MERCADO_PAGO` vazio de propósito: a taxa do link do MP comia ~R$ 14). `PRECO_ANUAL` guarda o
  valor (nome antigo). No painel, **"✅ Pagou R$ 67"** (`marcarPagou`) = `plano:'vitalicio'` + `info.pagoEm`; o quadro
  "Já entrou" soma os `pagoEm`. "👑 Grátis p/ sempre" continua para presentes (sem `pagoEm`).
- **Celular / iPhone (15/12/2026)**: `viewport-fit=cover` (áreas seguras valem: Dynamic Island, notch, barra do gesto em
  conteúdo, janelas, avisos). Janelas usam `--vvh`/`--vvt` (parte visível com teclado aberto) e o campo tocado rola para o
  meio; na janela de lançar os botões ficam presos no rodapé. `haptic()` no iPhone usa um interruptor nativo escondido.
  Lançar não espera o servidor (`_gravarSemEsperar`; trava toque duplo `_salvandoTx`); erros aparecem no próprio campo
  (`erroCampo`). Aviso "Sem internet" no topo (`#aviso-offline`). Chart.js só baixa ao desenhar o gráfico (`carregarChartJs`).
  Ao voltar ao app depois de 10 min procura versão nova; se já tinha chegada, recarrega ao voltar (sem janela aberta).
  Testar áreas seguras: cópia com `env(safe-area-inset-*)` trocado por 59px/34px.
- **Abertura e cópia do aparelho (16/12/2026)**: `_dadosCompletos()` = ganhos, gastos, fixos e caixa chegaram do banco.
  Com a cópia na tela (`_copiaNaTela`) ela fica inteira até os quatro chegarem (não mistura pedaço novo com velho); sem cópia,
  o skeleton fica até chegar (desiste em 20 s). Pedaço recusado pelo banco: `_falhouDados`. Cópia só é gravada completa (agora
  também com `rendaJogo`, `lemb`, `jornada`). Medalhas, "Subiu de nível" (guarda o maior nível do mês) e confete só com
  `_prontoParaComemorar()`; contas do mês (`gerarFixosRecorrentes`) só com os fixos do banco; aviso de contas a vencer e
  lembrete da noite só com dados completos (`_aposDadosCompletos`).
- **Apagar com Desfazer (17/12/2026)**: `apagarComDesfazer` some na hora e apaga no banco em 4 s; o que falta apagar fica
  anotado em `grana_apagar_{codigo}` e, se o app sair da tela, recarregar ou fechar, apaga já (`_apagarPendentesJa`); ao abrir,
  `_retomarApagar` termina. A cópia do aparelho nunca leva o que está sendo apagado (`_semApagados`).
- **Sair da conta (17/12/2026)**: `sairDoLogin` (trava `_saindo`) espera o banco apagar o que estava no Desfazer (até 4 s),
  faz `signOut` e só então `goOffline` e apaga o aparelho; se o `signOut` falhar, não apaga nada. Se saiu só pela metade,
  `grana_sair_pendente` termina de sair ao abrir. Caso raro: apagar e sair na hora com internet muito lenta (mais de 4 s) pode
  deixar o item no banco.
- **Segurança (16/12/2026)**: códigos novos com `crypto` (`gerarCodigo` = 10 caracteres sem 0/O/1/I/L; `solo_` + 10).
  Entrar numa conta = `pedirAcesso`: grava `tentativas/{uid}` = `{ts: serverTimestamp, cod, conv}` (o banco aceita 1 a cada 3 s)
  e só então `acesso/{uid}`. **Convite** (`grupos/{codigo}/convite`): se existir, o código para entrar é `CODIGO-CONVITE`
  (`codigoParaEntrar`, `separarCodigo`; guardado em `grana_conv`). Remover perfil tira o acesso de quem o usava e troca o
  convite numa gravação só; Configurações tem "Trocar código de convite". Quem perdeu o acesso não fica recarregando
  (`entrarComUsuario` confere e apaga `usuarios/{uid}`). Cópia do aparelho v2 com `uid` e no máximo 45 dias. Sair =
  `limparDadosConta` (apaga todo `grana_*` menos `grana_jogo`, `grana_instalar_fechado` e `grana_ocultar`).
  Regras novas (em `admin.html`): `criado`, `pagoEm`, `limitePessoas` só o dono; conta nova com `criado` de agora; sem plano
  em dia não **cria** ganho/gasto/conta (editar e apagar pode); `valor` número 0–100 mi; textos até 300.
  **Ordem para publicar**: primeiro o app (aceita regras velhas e novas), depois colar as regras no Firebase.
  Testes das regras: `testes-seguranca/` (`npm install`, `npm test`; precisa de Java). Não usam o banco real.
- **Auditoria dos cálculos (17/12/2026, branch `integracao-2026-12-17`)**: detalhes em `testes-calculos/AUDITORIA.md`.
  Toda a conta de dinheiro fica num bloco só no topo do script (`// ══ CÁLCULOS DE DINHEIRO` … `FIM DOS CÁLCULOS`):
  somas em **centavos inteiros** (`centavos`, `r2`, `_somaV`, `somaNum`, `_redV`/`_redN` para `.reduce`), `fmt`/`fmtSigned`
  (sem "- R$ 0,00"), `parseBR` (arredonda; "1.500" = mil e quinhentos), `resumoMes` (saldo do mês; `resumoDoMes`/`resumoDaTela`
  usam ela), `calcFechamento`, `fixosParaGerar`/`gerarContasDoMes`, `dividirParcelas`, `usoDoLimite`, `guardadoDe`/`calcDinheiro`.
  - **Contas do mês** (`gerarFixosRecorrentes`): id fixo `rec_<índice do mês>_<hash de pid|nome>[_n]`, criado por transação
    "só se não existir" (dois celulares não duplicam); `info/fixosGenMes` só é marcado **depois** de todas criadas (se parar,
    termina na próxima vez); só roda com os fixos vindos do banco (`_fixosDoBanco`). Contas antigas com id sorteado ficam como estão.
  - **Fechar mês**: `estadoFechamento` = aberto/fechado/mudou. Se os números mudaram depois de fechar, o botão vira
    "🔄 Números mudaram: atualizar o saldo de {mês}", mostra antigo→novo e grava `caixa` + `historico` numa gravação só;
    segue em cadeia nos meses já fechados, mas **não troca saldo inicial digitado à mão**.
  - `fixoPausado(f)` = pausada **e não paga** (conta paga sempre conta). Data de lançamento no futuro é bloqueada.
    Editar/marcar algo apagado no outro celular não cria "fantasma". Mudar nome/dia de parcela passa para as próximas não pagas.
  - Testes: `node testes-calculos/teste.mjs` (94 casos, tira as funções direto do `index.html`). As regras do banco **não mudaram**.
- **Regra única do saldo (17/12/2026)**: `dinheiroDaTela('todos' | pid)` → `{saldoTotal, reservado, comprometido, disponivel, resumo}`.
  Saldo total = saldo inicial + entradas − gastos − contas pagas; Reservado = reserva + espécie + cofrinho (em "Todos" entra o
  cofrinho sem dono); Comprometido = contas do mês não pagas (as puladas não); **Disponível = Saldo − Reservado − Comprometido**.
  Guardar/tirar não muda o Saldo total (não desconta duas vezes). O "Limite planejado" avisa "Segure os gastos" quando o
  Disponível fica negativo. Qualquer tela nova com esses números deve chamar `dinheiroDaTela` (a home redesenhada vai mostrar os 4).
  **Conferir com o dono**: a regra supõe que o saldo inicial já inclui o dinheiro guardado. Se a reserva ficar fora da conta,
  trocar `GUARDAR_TIRA_DO_SALDO` para `true` (aí guardar tira do Saldo total). Proposta: `testes-calculos/PROPOSTA-SALDO.md`.

## Tela de entrada (21/12/2026)
- Sem login, o app abre `tela-entrada` (`abrirEntrada`): logo, "Moevo", lema e dois botões — "Continuar com e-mail"
  (`abrirLogin('entrar')`) e "Entrar com meu código" (`selecionarModo('codigo')`, sem e-mail). Sem campos nessa tela.
- `tela-login` = "‹ Voltar" (`voltarDoLogin`, volta para onde estava: `_loginVoltar`), E-mail, Senha (Mostrar), Entrar,
  Esqueci minha senha e, no pé, "Primeira vez aqui? Criar conta" (modo `criar` continua igual). O "Voltar" da tela do código
  também volta para onde estava (`voltarDoCadastro`, `_cadVoltar`).
- Erros no próprio campo (`mostrarErroLogin` + `erroCampo`), sem apagar o e-mail; outros na faixa `#login-msg`. Botão
  mostra "Entrando…" com giro e trava toque duplo. Esqueci a senha sempre responde "Se esse e-mail tiver conta…".
- Login, recuperação e código são as mesmas funções de antes (nada mudou no banco nem nas regras).
- Capturas em `docs/capturas-entrada/`.

## Barra de baixo em pílula (21/12/2026)
- `.bottom-nav` flutua solta da borda (cantos 26px, sombra); a aba aberta ganha a pílula roxa (`.nav-btn.active::before`,
  degradê `#4E30C4 → #7356EC`, ícone e nome brancos). Os nomes das 4 abas continuam todos à vista (decisão do dono).
- Por ela ser mais alta, subiram juntos: fim da rolagem (`#app-content` 104px), aviso `.toast` (106px), `#instalar-banner`
  (96px) e o aviso de versão nova (98px), sempre + área segura. Esboço: `docs/esboco-barra-pilula.png`.

## Acabamento da interface (17/12/2026)
- `showToast(msg, 'success'|'error'|'warn')`: o `warn` (amarelo, sem ✕/✓) é para atenção (limite, "já são 4x", dia no vermelho); só um aviso por vez; com janela aberta o aviso sobe para o topo. Não escrever ✓/✅ na frase.
- `confirmarAcao({..., perigo:true})` deixa o botão vermelho (só onde apaga algo); sem isso é roxo. Fechar mês, trocar convite e remover pessoa usam essa janela (nada de `confirm()`/`prompt()`).
- Remover pessoa fica em Configurações › **Pessoas da conta** (`renderPessoasConta`, sem o "×" no topo); o código novo aparece em janela com Copiar (`abrirCodigoNovo`). Janelas de gravação usam `_travar(chave)` + `_gravarSemEsperar` e erros no campo (`erroCampo`).

## Backups
- **backup-antes-do-jogo-2026-12-15** (tag no Git, commit f584c2f): app como estava antes das ideias de jogo/gamificação.
  Cópia zipada em `Documents\Provifin-backups\provifin-antes-do-jogo-2026-12-15.zip`. Para voltar: trazer os arquivos
  dessa tag para a `main` num commit novo (`git checkout backup-antes-do-jogo-2026-12-15 -- .`) e fazer push.
- **backup-fim-do-dia-2026-12-16** (tag no Git, commit ce86336): app no fim do dia 16/12, com jogo, celular/iPhone e
  segurança prontos. Cópia zipada em `Documents\Provifin-backups\provifin-fim-do-dia-2026-12-16.zip`. Volta do mesmo jeito
  (`git checkout backup-fim-do-dia-2026-12-16 -- .`). Os dois backups ficam guardados; não apagar nenhum.

## Decisões do casal (não refazer)
- **Não** querem forma de pagamento (Pix/dinheiro/cartão).
- **Não** querem reserva para meses fracos (planejamento automático). A reserva de emergência/espécie
  que existe é só onde a pessoa guarda o X% do dia — pedida pelo dono em dez/2026.
- Cada pessoa só edita as próprias contas.

## Ideias ainda não feitas (sugeridas, não pedidas)
E-mail de boas-vindas com visual próprio: o Firebase
**não deixa editar o texto** dos e-mails (só idioma, já em português) — precisaria de EmailJS ou SMTP próprio.

## Onde paramos (atualizado 09/12/2026)
Tudo publicado (marca Provifin, cobrança anual, atualização sozinha, Histórico ao vivo). Falta: o dono mandar o link
do Mercado Pago (pôr em `LINK_MERCADO_PAGO`) e confirmar o Histórico com os dados reais.

### Antes (05/12/2026, noite)
Tudo publicado (app mais rápido, sem assinatura, saldo inicial, ícones PNG). Regras novas já estão no Firebase
(o projeto abre na conta Google `/u/0/` do Chrome). Próximo, combinado para o dia seguinte: **cobrança pelo
Mercado Pago** — etapa 1: tela no fim do teste com link do MP + liberar pelo painel; etapa 2: webhook liberando
sozinho (fora do app; chave secreta nunca no `index.html`). Decidido em 06/12/2026: **só plano anual**, **30 dias de teste** para conta nova,
**quem já usa continua vitalício de graça**, e sem pagar o app **deixa ver mas não lançar**. Valor: **R$ 67,00 por ano**. Falta: link do MP. Depois: limite de pessoas por conta.
Adiados: e-mail de boas-vindas com visual próprio.

## Assinatura (desde 06/12/2026)
- Conta nova: **30 dias de teste** (`plano:'trial'`). Depois, só **plano anual**, pago pelo link do Mercado Pago;
  o dono libera no painel (botão **+1 ano**). Sem pagar: **vê tudo, mas não lança** (`abrirModal`/`confirmarFixo` abrem `abrirAssinar`).
- **Contas criadas antes de 06/12/2026 são grátis para sempre**: `CONTAS_ANTIGAS_ATE` (no app e no painel) — sem `criado` também conta como antiga.
- No topo de `index.html`: `PRECO_ANUAL` e `LINK_MERCADO_PAGO` (vazios até o dono mandar). Sem link, o botão vira "Assinar pelo WhatsApp".
- Aviso na home (`renderAvisoPlano`): teste nos últimos 7 dias, plano pago nos últimos 15, e vermelho quando venceu.
- Regras: conta nova só nasce `trial` de até 32 dias.
Ícones: `favicon.ico`, `icon-180.png` (iPhone), `icon-192/512.png` (any) e `icon-maskable-192/512.png` (maskable),
todos com o desenho do `icon.svg` (coroa dourada). "Em caixa" agora se chama **Saldo inicial do mês**.
Convite de instalar só aparece depois de 20s de uso ou do primeiro lançamento.

## Como testar
Testar com Firebase falso (localStorage `fake_db`) servindo uma cópia do `index.html` localmente,
nunca no banco real. O falso precisa imitar também o login (`fake_auth_users`, `fake_auth_cur`) e as regras
(`fake_admin_uid` diz quem é o dono). Depois do push, conferir se o site já tem a mudança antes de avisar.
Commits em português, curtos.
