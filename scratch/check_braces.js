import fs from 'fs';
const content = fs.readFileSync('c:/Users/HP/Downloads/test/am-ford-v2/src/app/actions/email-actions.ts', 'utf8');

let braces = 0;
let lineNum = 1;
for (let i = 0; i < content.length; i++) {
  if (content[i] === '{') braces++;
  if (content[i] === '}') braces--;
  if (content[i] === '\n') lineNum++;
  
  if (braces < 0) {
    console.log(`Mismatch at line ${lineNum}: too many closing braces`);
    process.exit(1);
  }
}

if (braces > 0) {
  console.log(`Mismatch: ${braces} opening braces left open at end of file`);
  process.exit(1);
}

console.log('Braces matched perfectly!');
