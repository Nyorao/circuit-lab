// node build.js：把 dev.html 和它引用的 css、js 合成一个文件，输出 index.html 和 电学实验室.html（内容相同，单独拷走就能用）
const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r\n/g, '\n');
const out = rd('dev.html').replace(/<link rel="stylesheet" href="([^"]+)">/, (_, f) => '<style>\n' + rd(f) + '</style>').replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + rd(f).replace(/<\/script/gi, '<\\/script') + '</script>');
if (/<script src=|<link rel="stylesheet"/.test(out)) throw new Error('还有没合并进来的文件');
for (const f of ['index.html', '电学实验室.html']) fs.writeFileSync(path.join(__dirname, f), out);
console.log('已生成 index.html 和 电学实验室.html', (out.length / 1024 | 0) + ' KB');
