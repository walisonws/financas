# Marca Moevo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o nome Provifin por Moevo e aplicar o visual do Esboço 1 (ícone "M" com seta e moeda, Sora, ouro #F2C94C).

**Architecture:** Troca de textos e variáveis no lugar (`index.html`, `admin.html`, `manifest.json`, `sw.js`); ícone novo em `icon.svg`,
PNGs/ICO/og-image gerados por um script de imagens fora do repositório (Chrome headless + Pillow).

**Tech Stack:** HTML/CSS/JS num arquivo só, Chrome headless, Python Pillow.

**Spec:** `docs/superpowers/specs/2026-12-18-marca-moevo-design.md`

## Global Constraints
- Nome: **Moevo**. Lema: **Finanças com propósito**.
- Chaves do aparelho `grana_*`, `granapro_tema` e `provifin_auto_atualizou` não mudam.
- Nada no Firebase / regras / dados. Nenhuma funcionalidade sai.
- Ícone: fundo #2A1658 → #5B3BE0; "M" #F6F4FF; moeda #F2C94C com aro #C99A1C. Ouro do app: #F2C94C.
- `icon-192/512.png` com cantos transparentes (rx 112/512); `icon-180.png` e `icon-maskable-*` quadrados cheios (maskable com o desenho dentro de 80%).
- `favicon.ico` com 16/32/48. `og-image.png` 1200×630.
- Sem publicar: só commits na branch `worktree-marca-moevo`.

## Review Focus
1. Quem já usa abre o app: continua logado, mesmo tema, e vê o aviso "Provifin agora se chama Moevo" uma vez só.
2. Conta nova (boas-vindas/criar conta): não vê o aviso de troca de nome.
3. Tema claro e escuro: a letra Sora e o dourado novo ficam legíveis no topo, boas-vindas e liberar.
4. Nenhum "Provifin" visível sobrou (busca no `index.html`/`admin.html`, menos chaves e comentários de histórico).
5. Ícone pequeno (16/32 px na aba) ainda dá para reconhecer.

---

### Task 1: Nome, lema, letra e ouro no app
**Files:** Modify `index.html`
- [ ] Trocar todo "Provifin" visível por "Moevo" (metas, `<title>`, boas-vindas, topo, liberar, instalar, WhatsApp, resumo, CSV `moevo-<mês>.csv`, .ics `PRODID:-//Moevo//PT-BR` e `@moevo`, notificação, `?v=moevo` no og-image). Manter `provifin_auto_atualizou`.
- [ ] Fonte: link do Google Fonts troca Quicksand por `Sora:wght@500;600;700;800`; `--fonte-marca:'Sora','Inter',sans-serif`.
- [ ] `--ouro:#f2c94c`; comentário da marca atualizado.
- [ ] Verificar: `grep -n -i provifin index.html` só mostra `provifin_auto_atualizou`.
- [ ] Commit.

### Task 2: Aviso único da troca de nome
**Files:** Modify `index.html`
- [ ] `avisarNomeNovo()`: se `localStorage.grana_aviso_moevo` não existe e a pessoa já tinha conta (dados chegaram e `info.criado` é anterior a 18/12/2026 ou ausente), mostra janela "O Provifin agora se chama Moevo. Seus dados continuam todos aqui." com botão "Entendi"; grava `grana_aviso_moevo=1`. Chamada em `_aposDadosCompletos`. Conta nova: grava a chave sem mostrar.
- [ ] `limparDadosConta` mantém `grana_aviso_moevo` (é do aparelho).
- [ ] Testar com Firebase falso: conta antiga vê 1 vez; recarregar não vê; conta nova não vê.
- [ ] Commit.

### Task 3: Ícone e imagens
**Files:** Modify `icon.svg`, `icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png`, `favicon.ico`, `og-image.png`
- [ ] Desenhar `icon.svg` 512×512 (rx 112) com o "M" que sobe até a moeda.
- [ ] Gerar PNGs com Chrome headless; ICO com Pillow (16/32/48); og-image com ícone + "Moevo" (Sora) + lema sobre o fundo noite.
- [ ] Conferir tamanhos e cantos com Pillow (mesmo padrão dos atuais).
- [ ] Commit.

### Task 4: Painel, manifest, service worker
**Files:** Modify `admin.html`, `manifest.json`, `sw.js`
- [ ] `admin.html`: "Moevo · Admin", "Painel Moevo", WhatsApp "seu Moevo"; fonte/ícone se usar.
- [ ] `manifest.json`: name/short_name "Moevo", description com "Moevo — finanças com propósito".
- [ ] `sw.js`: comentário e `CACHE = 'moevo-v1'`.
- [ ] Commit.

### Task 5: Teste e prints; CLAUDE.md
- [ ] Servir cópia local com Firebase falso; prints (boas-vindas, home claro/escuro, aviso, liberar, painel, ícones) para o dono.
- [ ] `CLAUDE.md`: seção "Marca Moevo"; nome no título do arquivo; nota sobre iPhone precisar reinstalar para ver o ícone novo.
- [ ] Commit. Publicar só com "pode publicar".
