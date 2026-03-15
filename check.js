const fs = require('fs');
const path = require('path');
const dir = 'src/components/features/merchant';
const files = fs.readdirSync(dir);
const stats = files.map(f => ({ name: f, mtime: fs.statSync(path.join(dir, f)).mtime.getTime() }));
stats.sort((a, b) => b.mtime - a.mtime);
console.log(stats.slice(0, 5).map(s => s.name + ': ' + new Date(s.mtime).toISOString()).join('\n'));
