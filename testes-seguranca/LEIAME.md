# Testes de segurança do Provifin

Testam as regras do banco (as mesmas do `admin.html`) num **simulador do Firebase** no computador.
Não usam nem mexem no banco de verdade.

Precisa de Node e Java 11+ no PATH. Uma vez: `npm install` nesta pasta. Depois: `npm test`.

Cenários: conta de outra pessoa, entrar sem autorização (limite de tentativas e convite),
remover perfil tira o acesso, operações de administrador, pagamento, formato dos dados e
duas pessoas gravando ao mesmo tempo.
