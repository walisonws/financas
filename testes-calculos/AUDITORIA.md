# Auditoria dos cálculos de dinheiro do Provifin (16–17/12/2026)

Nada aqui foi publicado nem commitado. As mudanças estão só no `index.html` desta pasta.
Para publicar, o dono precisa dizer sim.

## Erros encontrados e corrigidos
| # | O que acontecia | Como ficou |
|---|---|---|
| E1 | Na virada do mês, o app marcava o mês como gerado ANTES de criar as contas. Se algo parasse no meio, as contas do mês se perdiam | O mês só é marcado depois que todas as contas existem. Se parar no meio, o app termina na próxima vez |
| E2 | A geração podia rodar com a cópia velha do aparelho | Só roda com a lista que acabou de chegar do banco |
| E3 | Cada conta gerada recebia um código sorteado, então dois celulares gerando juntos duplicavam | Código fixo por conta e mês (`rec_<mês>_<conta>`), criado só se ainda não existir. **Esperando o sim do dono (ver abaixo)** |
| E4 | Mês pulado que só tinha parcelas perdia as contas que se repetem | O app busca o último mês que tem contas que se repetem |
| E5 | Duas contas com o mesmo nome: só a primeira era copiada | As duas são copiadas |
| E6 | Corrigir um lançamento depois de fechar o mês não atualizava o saldo que passou para o mês seguinte | O botão vira "🔄 Números mudaram: atualizar o saldo", mostra o valor antigo e o novo e grava tudo de uma vez. O saldo inicial digitado à mão não é apagado |
| E7 | Erros de centavos (ex.: "- R$ 0,00", 99,9999999) | As somas são feitas em centavos inteiros |
| E8 | Meta digitada como "1.500" virava R$ 1,50 | Agora vira R$ 1.500 |
| E9 | Limite e revisão de contas liam "1.5" como 15 | Leitura correta |
| E10 | 99,6% do limite já aparecia como "estourou" | Só estoura quando passa do limite. Igual ao limite aparece como "chegou no limite" |
| E11 | O resumo da semana mostrava "Sobrou" mesmo com saldo negativo | Mostra "Faltou", em vermelho |
| E12 | A data "Outra" era ignorada se não fosse mexida, e o app aceitava datas no futuro | A data do campo vale, e data depois de hoje é bloqueada |
| E13 | Corrigir ou marcar como paga uma conta apagada no outro celular criava um registro "fantasma" | Mostra um aviso e não grava |
| E14 | Conta paga e pausada contava diferente em telas diferentes | Paga sempre conta |
| E15 | Parcela de valor muito pequeno podia ficar negativa, e mudar o nome ou o dia de uma parcela não passava para as próximas | Divisão exata em centavos. Ao mudar, as próximas parcelas não pagas acompanham |
| E16 | `parseBR` não arredondava para centavos | Arredonda |

**Não mudado (é para conferir com os dados reais):** a Home em "Todos" conta lançamentos de uma pessoa removida, e o Resumo não. Isso só acontece se a remoção parou no meio.

## Testes
- `node testes-calculos/teste.mjs`: **85 certos, 0 errados**. Inclui R$ 1.500,00, R$ 0,50 e R$ 10.000,99, a geração com dois celulares ao mesmo tempo, a interrupção no meio e os fechamentos em sequência.
- `testes-seguranca` (`npm test`): **66 passaram, 0 falharam**. Inclui 8 testes novos das gravações. As regras (`REGRAS`) **não mudaram**, então o dono não precisa colar as regras de novo.
- App testado com o Firebase falso: geração do mês, interrupção, fechar o mês, corrigir um lançamento antigo e atualizar o saldo, data "Outra", data no futuro, conta fantasma e meta "1.500".

## Precisa do sim do dono: códigos fixos das contas geradas (E3)
Nenhum caminho nem campo novo no banco, e as regras continuam as mesmas. Só o código da conta gerada muda: antes era sorteado, agora é `rec_<mês>_<conta>`.
As contas que já existem não são mexidas.
Se o dono disser não, eu volto ao código sorteado e mantenho as outras correções. Nesse caso continua um risco pequeno: dois celulares gerando as contas exatamente juntos podem duplicar.

## Pendente
- Pedido novo, ainda não começado: a regra central do saldo (Saldo total, Dinheiro reservado, Dinheiro comprometido, Disponível para gastar). Primeiro vou explicar a regra ao dono e esperar o sim.
- Atualizar o `CLAUDE.md`.
- Outra sessão está mexendo no visual da home no mesmo `index.html`. Juntar as duas mudanças pode dar conflito nas linhas de cálculo.
