# Marca Moevo — design curto (18/12/2026)

## Por quê
O dono precisa trocar o nome do app, que deixa de ser "Provifin" e passa a ser **Moevo** (moeda + evolução). Ele viu 3 esboços
e escolheu o **Esboço 1, Roxo que sobe**. Lema: **Finanças com propósito** (o mesmo de hoje).

## O que muda
- **Nome**: "Provifin" vira "Moevo" em tudo o que a pessoa vê: título, metas do link, topo, boas-vindas, instalar,
  liberar, WhatsApp, resumo compartilhado, planilha (`moevo-<mês>.csv`), agenda (.ics), notificação.
- **Ícone** (`icon.svg`): "M" cujo último traço sobe como uma seta até a moeda dourada, num fundo violeta (#2A1658 → #5B3BE0).
  Os PNGs (180/192/512, maskable 192/512) e o `favicon.ico` são gerados a partir dele pelo Chrome headless.
  O `og-image.png` mostra o ícone e o nome Moevo sobre o fundo noite, com o lema.
- **Letra**: Sora no lugar de Quicksand (`--fonte-marca`); Inter continua nos números e textos.
- **Cor**: ouro #E3C13C → #F2C94C. As outras cores continuam iguais (o esboço já usava a paleta atual).
- **Painel** (`admin.html`): "Painel Moevo", mensagens do WhatsApp com "seu Moevo".
- **manifest**: name/short_name/description. **sw.js**: `CACHE` passa de `provifin-v4` para `moevo-v1` (o ícone muda no mesmo endereço).
- **Aviso único** para quem já usa: "O Provifin agora se chama Moevo. Seus dados continuam todos aqui." Aparece uma vez
  por aparelho (chave nova `grana_aviso_moevo`), só para quem já tem conta (conta nova não vê).
- `CLAUDE.md`, seção da marca.

## O que não muda (anti-objetivos)
- Chaves do aparelho `grana_*` e `granapro_tema` (e `provifin_auto_atualizou` do sessionStorage): continuam iguais.
- Banco/Firebase, regras, dados: nada.
- Endereço do site (`/financas/`), nenhuma funcionalidade.
- A logo antiga `marca/provifin-logo-original.jpg` fica guardada. Vídeo dos Reels e guia da marca ficam para depois.

## Caminhos considerados
1. **Trocar no lugar** (nome, ícone, letra, cor) — escolhido: o esboço usa a paleta atual, então é uma troca pequena.
2. Refazer o CSS com as cores do esboço — desnecessário (as cores já batem).
3. Mostrar "Moevo (antigo Provifin)" no topo por um tempo — trocado pelo aviso único, que não polui a tela.

## Teste
Cópia local com Firebase falso (`fake_db`), prints no celular (claro e escuro, boas-vindas, aviso, ícone na tela).
Publicar só com o "pode publicar" do dono.
