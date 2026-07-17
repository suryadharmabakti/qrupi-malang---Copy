
const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, 'qrupi-malang.html');
const content = fs.readFileSync(htmlPath, 'utf8');

// Extract CSS
const styleMatch = content.match(/<style>([\s\S]*?)<\/style>/);
if (styleMatch) {
  const cssContent = styleMatch[1].trim();
  fs.writeFileSync(path.join(__dirname, 'style.css'), cssContent);
  console.log('Extracted style.css');
}

// Extract JS
const scriptMatch = content.match(/<script>([\s\S]*?)<\/script>/);
if (scriptMatch) {
  const jsContent = scriptMatch[1].trim();
  fs.writeFileSync(path.join(__dirname, 'main.js'), jsContent);
  console.log('Extracted main.js');
}

// Create clean HTML
let cleanHtml = content
  .replace(/<style>[\s\S]*?<\/style>/, '<link rel="stylesheet" href="style.css">')
  .replace(/<script>[\s\S]*?<\/script>/, '<script type="module" src="main.js"></script>');

fs.writeFileSync(path.join(__dirname, 'index.html'), cleanHtml);
console.log('Created index.html');
