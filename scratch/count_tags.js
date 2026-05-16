
const fs = require('fs');
const content = fs.readFileSync('c:\\Users\\HP\\Downloads\\test\\am-ford-v2\\src\\components\\modals\\approval-completed-modal.tsx', 'utf8');

let openDivs = 0;
let closeDivs = 0;
let openBraces = 0;
let closeBraces = 0;
let openParens = 0;
let closeParens = 0;

const divRegex = /<div/g;
const closeDivRegex = /<\/div>/g;
const braceRegex = /\{/g;
const closeBraceRegex = /\}/g;
const parenRegex = /\(/g;
const closeParenRegex = /\)/g;

openDivs = (content.match(divRegex) || []).length;
closeDivs = (content.match(closeDivRegex) || []).length;
openBraces = (content.match(braceRegex) || []).length;
closeBraces = (content.match(closeBraceRegex) || []).length;
openParens = (content.match(parenRegex) || []).length;
closeParens = (content.match(closeParenRegex) || []).length;

console.log(`Divs: ${openDivs} open, ${closeDivs} close`);
console.log(`Braces: ${openBraces} open, ${closeBraces} close`);
console.log(`Parens: ${openParens} open, ${closeParens} close`);
