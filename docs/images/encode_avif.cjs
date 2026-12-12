// Encode the lossless PNG intermediates from build_derivatives.py to AVIF with sharp.
// Usage: NODE_PATH=<dir with node_modules/sharp> node docs/images/encode_avif.cjs <scratch-dir>
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const scratch = process.argv[2];
const outDir = path.resolve(__dirname, '..', '..', 'site', 'public', 'img');

(async () => {
  for (const file of fs.readdirSync(scratch).filter((f) => f.endsWith('.png'))) {
    const dest = path.join(outDir, file.replace(/\.png$/, '.avif'));
    await sharp(path.join(scratch, file)).avif({ quality: 55, effort: 6 }).toFile(dest);
    console.log(`${path.relative(process.cwd(), dest)} ${Math.round(fs.statSync(dest).size / 1024)} KB`);
  }
})();
