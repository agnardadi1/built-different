/* Puts the version from game.js on every file index.html loads: node tools/stamp.js. Run it before every push,
   or phones can mix files from two versions. */
const fs = require('fs'), D = __dirname + '/../', v = /VERSION = '([^']+)'/.exec(fs.readFileSync(D + 'game.js', 'utf8'))[1];
fs.writeFileSync(D + 'index.html', fs.readFileSync(D + 'index.html', 'utf8').replace(/((?:src|href)="(?!http|data:|\/)[\w-]+\.(?:js|css))(?:\?v=[^"]*)?"/g, `$1?v=${v}"`)); console.log('stamped', v);
