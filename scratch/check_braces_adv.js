import fs from 'fs';
const content = fs.readFileSync('c:/Users/HP/Downloads/test/am-ford-v2/src/app/actions/email-actions.ts', 'utf8');

let braces = 0;
let lineNum = 1;
let inString = false;
let quoteChar = '';
let inBacktick = false;

for (let i = 0; i < content.length; i++) {
  const char = content[i];
  const nextChar = content[i+1];
  
  if (char === '\n') lineNum++;
  
  if (!inString && !inBacktick) {
    if (char === '"' || char === "'") {
      inString = true;
      quoteChar = char;
    } else if (char === '`') {
      inBacktick = true;
    } else if (char === '{') {
      braces++;
    } else if (char === '}') {
      braces--;
      if (braces < 0) {
        console.log(`Mismatch at line ${lineNum}: too many closing braces`);
        process.exit(1);
      }
    }
  } else if (inString) {
    if (char === quoteChar && content[i-1] !== '\\') {
      inString = false;
    }
  } else if (inBacktick) {
    if (char === '`' && content[i-1] !== '\\') {
      inBacktick = false;
    } else if (char === '$' && nextChar === '{') {
      // Expression inside backtick
      braces++;
      i++; // skip {
    }
  }
}

if (braces > 0) {
  console.log(`Mismatch: ${braces} opening braces left open at end of file`);
  process.exit(1);
}

console.log('Braces matched perfectly!');
