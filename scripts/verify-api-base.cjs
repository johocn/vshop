/**
 * H5 产物 API 域名校验：确认 dist/build/h5 内的 JS 使用预期的 API 域名，
 * 且不残留旧站域名，避免「用默认 production 模式构建后部署到 lindabang」这类事故。
 *
 * 用法：node scripts/verify-api-base.cjs www.lindabang.cn [禁止出现的域名...]
 */
const fs = require('fs');
const path = require('path');

const [, , expectedHost, ...forbiddenHosts] = process.argv;
if (!expectedHost) {
    console.error('用法: node scripts/verify-api-base.cjs <期望域名> [禁止域名...]');
    process.exit(2);
}

const assetsDir = path.join(__dirname, '..', 'dist', 'build', 'h5', 'assets');
if (!fs.existsSync(assetsDir)) {
    console.error(`[verify-api-base] 未找到产物目录: ${assetsDir}，请先执行构建`);
    process.exit(2);
}

const files = fs.readdirSync(assetsDir).filter(f => f.endsWith('.js'));
const contents = files.map(f => ({ file: f, text: fs.readFileSync(path.join(assetsDir, f), 'utf8') }));
const all = contents.map(c => c.text).join('\n');

const problems = [];
if (!all.includes(`https://${expectedHost}`)) {
    problems.push(`未找到 API 域名 https://${expectedHost}`);
}
for (const host of forbiddenHosts.filter(Boolean)) {
    const hit = contents.find(c => c.text.includes(host));
    if (hit) problems.push(`产物 ${hit.file} 含禁止域名 ${host}`);
}

if (problems.length) {
    console.error('[verify-api-base] 校验失败：\n- ' + problems.join('\n- '));
    console.error(`[verify-api-base] 期望产物指向 https://${expectedHost}，请确认构建模式与目标站点匹配（lindabang → npm run build:h5:lindabang）`);
    process.exit(1);
}

console.log(`[verify-api-base] OK：${files.length} 个 JS 产物均指向 https://${expectedHost}`);
