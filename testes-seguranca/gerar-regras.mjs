// Tira as regras do admin.html (REGRAS) e grava database.rules.json para o simulador.
// "dono-teste" faz o papel do dono (ADMIN_UID) nos testes.
import fs from 'fs';
const h = fs.readFileSync(new URL('../admin.html', import.meta.url), 'utf8');
const m = h.match(/const REGRAS = `([\s\S]*?)`;/);
const regras = JSON.parse(m[1]);
fs.writeFileSync(new URL('./database.rules.json', import.meta.url), JSON.stringify(regras, null, 2).replaceAll('ADMIN_UID', 'dono-teste'));
console.log('database.rules.json gerado a partir do admin.html');
