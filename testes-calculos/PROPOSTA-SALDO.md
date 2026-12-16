# Proposta: uma regra só para o saldo (esperando o sim do dono)

Ainda não mudei nenhuma fórmula. Isto é só a proposta.

## Como o app faz hoje
- **Saldo do mês** (Início e Resumo) = saldo inicial + entradas − gastos − contas fixas **pagas**.
  As duas telas já usam a mesma conta (`resumoMes`), e a aba Lançamentos só mostra "Entrou" e "Saiu" da lista.
- **Guardar** na reserva, em espécie ou no cofrinho **não vira gasto**: o dinheiro continua dentro do saldo e
  aparece também em "Guardado". Por isso nunca é descontado duas vezes. Mas hoje o app não mostra
  quanto do saldo já está separado, e o "Limite planejado" usa o saldo inteiro, com o dinheiro guardado junto.
- **Contas ainda não pagas** não saem do saldo. Aparecem só no Resumo ("contas ainda a pagar").
- **Transferência entre vocês dois** não existe no app hoje. Só existe guardar e tirar da reserva e do cofrinho.
- A reserva e o cofrinho não são "do mês": eles acumulam. O fechamento do mês só passa o saldo adiante.

## A regra proposta (4 números, sempre a mesma conta em todas as telas)
1. **Saldo total** = saldo inicial + entradas − gastos − contas fixas pagas. *(É o mesmo de hoje.)*
2. **Dinheiro reservado** = reserva de emergência + dinheiro em espécie + cofrinho.
3. **Dinheiro comprometido** = contas fixas do mês que **ainda não foram pagas** (as puladas no mês não entram).
4. **Disponível para gastar** = Saldo total − Reservado − Comprometido. Pode dar negativo. Nesse caso o app avisa "Segure os gastos".

Como cada movimento mexe nos números:
| Movimento | Saldo total | Reservado | Comprometido | Disponível |
|---|---|---|---|---|
| Recebi R$ 100 | +100 | — | — | +100 |
| Gastei R$ 100 | −100 | — | — | −100 |
| Guardei R$ 100 na reserva ou no cofrinho | **não muda** | +100 | — | −100 |
| Tirei R$ 100 da reserva ou do cofrinho | **não muda** | −100 | — | +100 |
| Conta nova de R$ 100, ainda não paga | não muda | — | +100 | −100 |
| Paguei essa conta | −100 | — | −100 | **não muda** |

Guardar só muda o dinheiro de lugar: ele sai do Disponível e entra no Reservado. Nunca é descontado duas vezes.
Pagar uma conta que já estava comprometida não muda o Disponível, porque ele já estava separado.

Por pessoa e em "Todos": cada pessoa vê o saldo, a reserva, a parte do cofrinho e as contas dela.
"Todos" soma as duas pessoas. O dinheiro do cofrinho que ficou **sem dono** (guardado antes da divisão por pessoa) só aparece em "Todos".

Histórico e fechamento **não mudam**: o saldo que passa para o mês seguinte continua sendo o **Saldo total**.
A reserva e o cofrinho continuam acumulando, como hoje.

## Exemplos
**1. O exemplo do dono:** saldo inicial 2.500 + entradas 1.000 − gastos 250 − contas pagas 300
→ **Saldo total R$ 2.950**. Sem reserva nem conta em aberto: Reservado 0, Comprometido 0, **Disponível R$ 2.950**.
Com uma conta de luz de R$ 200 ainda não paga: Comprometido 200 → **Disponível R$ 2.750**.

**2. Com reserva:** o mesmo mês, com R$ 300 guardados na reserva de emergência, R$ 100 em espécie e a luz de R$ 200 ainda não paga.
- Saldo total **R$ 2.950** (guardar não é gasto)
- Reservado **R$ 400**
- Comprometido **R$ 200**
- Disponível **R$ 2.350** (= 2.950 − 400 − 200)

Se guardar contasse também como gasto, o Disponível daria R$ 1.950. Esse é o erro de "descontar duas vezes" que a regra evita.

**3. Casal com cofrinho:**
- Walison: 1.000 + 2.000 − 400 − 600 = Saldo **R$ 2.000**. Reserva R$ 300, cofrinho R$ 150, aluguel da cadeira R$ 250 não pago
  → Reservado 450, Comprometido 250, **Disponível R$ 1.300**.
- Esposa: 500 + 1.500 − 300 − 200 = Saldo **R$ 1.500**. Cofrinho R$ 50, nenhuma conta em aberto
  → Reservado 50, **Disponível R$ 1.450**.
- Todos: Saldo **R$ 3.500**, Reservado R$ 580 (300 + 150 + 50 + 80 do cofrinho sem dono), Comprometido R$ 250
  → **Disponível R$ 2.670**. Isso dá R$ 80 a menos que 1.300 + 1.450, por causa do cofrinho sem dono.

## Uma dúvida para o dono
A regra parte de um princípio: **o saldo inicial do mês já inclui o dinheiro guardado.** É assim quando o saldo
vem do "Fechar mês", porque guardar nunca saiu do saldo. Mas se alguém digitar o saldo inicial olhando só o
extrato do banco, e a reserva estiver em outro lugar (outra conta ou dinheiro em casa), o Disponível vai aparecer menor do que é.
**Como vocês fazem?** Se a reserva fica fora da conta, a regra muda num ponto só: guardar passa a tirar do Saldo total.

## O que vou fazer depois do sim
- Uma função central com nome claro, **`dinheiroDaTela(alvo)`**, que devolve `{ saldoTotal, reservado, comprometido, disponivel }`.
  A conta em si (`calcDinheiro`) fica no bloco de cálculos, com testes em `testes-calculos/`, incluindo os 3 exemplos acima.
- O "Limite planejado" e o aviso "Segure os gastos" passam a usar o Disponível.
- Mostrar os 4 números fica para a sessão do redesign da home. Eu só entrego a função.
- Nada muda no banco: só leitura do que já existe.
