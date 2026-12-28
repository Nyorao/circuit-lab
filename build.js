// node build.js：把网站打包成一个可单独分发的 HTML 文件
const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const out = rd('index.html').replace(/<link rel="stylesheet" href="([^"]+)">/, (_, f) => '<style>\n' + rd(f) + '</style>').replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + rd(f).replace(/<\/script/gi, '<\\/script') + '</script>');
fs.writeFileSync(path.join(__dirname, '电学实验室.html'), out); console.log('已生成 电学实验室.html', (out.length / 1024 | 0) + ' KB');
