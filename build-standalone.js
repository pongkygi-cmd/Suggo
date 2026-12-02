// Builds sugo-standalone.html – the whole app in ONE file (CSS + JS inlined). Run: node build-standalone.js
const fs = require('fs'), path = require('path');
const rd = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
let html = rd('index.html');
html = html.replace(/<link rel="stylesheet" href="style.css"[^>]*>/, () => '<style>\n' + rd('style.css') + '\n</style>');
html = html.replace(/<link rel="manifest"[^>]*>\n?\s*/, '');
html = html.replace(/<link rel="(icon|apple-touch-icon)"[^>]*>\n?\s*/g, '');
html = html.replace('<script>window.__missing = [];</script>', '<script>window.__missing = []; window.SUGO_STANDALONE = true;</script>');
html = html.replace(/<script src="([^"]+)"[^>]*><\/script>/g, (m, src) => '<script>\n' + rd(src).replace(/<\/script/gi, '<\\/script') + '\n</script>');
fs.writeFileSync(path.join(__dirname, 'sugo-standalone.html'), html);
console.log('sugo-standalone.html', Math.round(html.length / 1024) + ' KB');
