const fs = require('fs');

const indexHtml = fs.readFileSync('index.html', 'utf8');
const lines = indexHtml.split('\n');

// Find function definitions and line numbers
const fnLines = [];
lines.forEach((l, idx) => {
  const m = l.match(/(?:async\s+)?function\s+([a-zA-Z0-9_$]+)\s*\(([^)]*)\)/);
  if (m) {
    fnLines.push({ name: m[1], params: m[2], line: idx + 1 });
  }
});

console.log(`Total functions: ${fnLines.length}`);
fnLines.forEach((fn, i) => {
  const nextLine = fnLines[i + 1] ? fnLines[i + 1].line : lines.length;
  const body = lines.slice(fn.line - 1, Math.min(nextLine - 1, fn.line + 25)).join('\n');
  console.log(`\n=== Function: ${fn.name}(${fn.params}) at Line ${fn.line} ===`);
  console.log(body.slice(0, 500) + (body.length > 500 ? '...' : ''));
});
