# Auditoria dos cálculos de dinheiro do Provifin (16–17/12/2026)

Tudo está na branch `integracao-2026-12-17`, sem push. Para publicar, o dono precisa dizer sim.
O dono aprovou os códigos fixos (`rec_`) e a regra única do saldo em 17/12/2026.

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

## Regra única do saldo (feita em 17/12/2026)
`dinheiroDaTela(alvo)` devolve Saldo total, Reservado, Comprometido e Disponível (veja `PROPOSTA-SALDO.md`).
O "Limite planejado" usa o Disponível. Os 3 exemplos da proposta estão nos testes (94 certos, 0 errados).
**Para conferir com o dono:** a regra supõe que o saldo inicial já inclui o dinheiro guardado. Se a reserva ficar fora da conta,
basta trocar `GUARDAR_TIRA_DO_SALDO` para `true`.

## Pendente
- Mostrar os 4 números na home fica com a sessão do redesign.
- Outra sessão mexe no visual da home: juntar com cuidado as linhas de cálculo.
