const fs = require('fs');

const indexHtml = fs.readFileSync('index.html', 'utf8');
const lines = indexHtml.split('\n');
const jsCode = lines.slice(1335, 2687).join('\n');

// Let us inspect CATEGORIAS, KEYWORDS, TELA_META, and estado initialization
const catMatch = jsCode.match(/const\s+CATEGORIAS\s*=\s*(\[[\s\S]*?\]);/);
if (catMatch) {
  try {
    const cats = eval(catMatch[1]);
    console.log(`CATEGORIAS Count: ${cats.length}`);
    cats.forEach(c => console.log(` - [${c.id}] ${c.nome} (${c.itens.length} itens, icon: ${c.icone}, cor: ${c.cor})`));
  } catch (e) {
    console.log('Error parsing CATEGORIAS:', e.message);
  }
}

const kwMatch = jsCode.match(/const\s+KEYWORDS\s*=\s*(\{[\s\S]*?\});/);
if (kwMatch) {
  console.log('KEYWORDS found. Keys:', Object.keys(eval('(' + kwMatch[1] + ')')).join(', '));
}

const metaMatch = jsCode.match(/const\s+TELA_META\s*=\s*(\{[\s\S]*?\});/);
if (metaMatch) {
  console.log('TELA_META screens:', Object.keys(eval('(' + metaMatch[1] + ')')).join(', '));
}

// Let us inspect Supabase queries in the code
const supabaseCalls = [];
const supaRegex = /supabaseClient\s*\.\s*from\s*\(\s*['"]([a-zA-Z0-9_]+)['"]\s*\)\s*\.([a-zA-Z0-9_]+)/g;
let scMatch;
while ((scMatch = supaRegex.exec(jsCode)) !== null) {
  supabaseCalls.push(`${scMatch[1]}.${scMatch[2]}`);
}
console.log('\nSupabase Client Queries:', Array.from(new Set(supabaseCalls)).join(', '));

// Let us inspect RPC calls
const rpcCalls = [];
const rpcRegex = /supabaseClient\s*\.\s*rpc\s*\(\s*['"]([a-zA-Z0-9_]+)['"]/g;
let rMatch;
while ((rMatch = rpcRegex.exec(jsCode)) !== null) {
  rpcCalls.push(rMatch[1]);
}
console.log('Supabase RPC Calls:', Array.from(new Set(rpcCalls)).join(', '));

