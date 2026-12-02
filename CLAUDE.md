# Grana Pro — anotações do projeto

App de finanças do casal (PWA). Site: https://walisonws.github.io/financas/
Repositório: walisonws/financas. Fazer push na `main` publica no GitHub Pages (leva ~1 min).

## Estrutura
- `index.html` — o app inteiro (HTML + CSS + JS num arquivo só, `<script type="module">`).
- `admin.html` — painel de administração (planos/assinaturas).
- `prototipo/` — protótipo do visual, com dados de exemplo (separado do app).
- `sw.js` — service worker. Depois de mudar o app, os usuários precisam fechar e abrir de novo.
- `docs/` — designs e planos antigos.
- `.github/workflows/acordar-banco-studio.yml` — despertador do banco do site Studio Lady's (veja abaixo).

## Banco (Firebase Realtime Database 10.12.0)
Tudo fica em `grupos/{codigo}/`:
- `info` — `modo`, `plano` (texto da assinatura: **nunca gravar objeto aqui**, já apagou o Pro uma vez), `validoAte`, `fixosGenMes`.
- `membros/{pid}` — `{nome, cor}`.
- `ganhos`, `gastos` — `{pid, desc/nome, valor, cat, mes, ts}`. `mes` é texto tipo "Dezembro 2026".
- `fixos` — contas do mês `{pid, nome, valor, dia, pago, mes, cat, parc?}` (parc = compra parcelada).
- `cofrinho` — por pessoa, com histórico.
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
- **Gastinhos que somam**: mesma descrição 4x+ no mês, média ≤ R$ 80, total ≥ R$ 60; aviso ao lançar.

## Decisões do casal (não refazer)
- **Não** querem forma de pagamento (Pix/dinheiro/cartão).
- **Não** querem reserva para meses fracos.
- Cada pessoa só edita as próprias contas.

## Ideias ainda não feitas (sugeridas, não pedidas)
Lembrete do DAS do MEI, melhor dia de compra no cartão, ordem para quitar dívidas, resumo semanal.

## Como testar
Testar com Firebase falso (localStorage `fake_db`) servindo uma cópia do `index.html` localmente,
nunca no banco real. Depois do push, conferir se o site já tem a mudança antes de avisar.
Commits em português, curtos.

## Site Studio Lady's (outro projeto)
https://studio-ladys.vercel.app — site do studio de sobrancelhas. O código **não** está neste computador.
Banco: Supabase, projeto `studio-ladys` (ref `rgcszjqxqeqqtolkgndv`), plano gratuito.
O plano gratuito **pausa o banco após 7 dias sem uso**, e aí o site dá erro de banco (dez/2026 aconteceu).
Solução: reativar o projeto no Supabase (leva alguns minutos). Para evitar, existe o workflow
`acordar-banco-studio.yml` aqui no repo, que lê `professionals` todo dia às 9h (Fortaleza).
Atenção: o GitHub desliga workflows agendados se o repositório ficar 60 dias sem commits.
