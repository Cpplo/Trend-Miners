// Build a complete static site for Vercel while preserving public/ URL paths.
const fs = require('fs');
const path = require('path');

const root = __dirname;
const output = path.resolve(root, 'dist');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const linkedFiles = [...html.matchAll(/(?:href|src)="(public\/[^"#?]+)"/g)]
  .map((match) => match[1]);

for (const relative of new Set(linkedFiles)) {
  const source = path.resolve(root, relative);
  if (!source.startsWith(root + path.sep) || !fs.existsSync(source)) {
    throw new Error(`Missing website file: ${relative}. Upload the actual file with its original extension.`);
  }
  if (path.extname(source).toLowerCase() === '.pdf') {
    const handle = fs.openSync(source, 'r');
    const signature = Buffer.alloc(5);
    try { fs.readSync(handle, signature, 0, 5, 0); } finally { fs.closeSync(handle); }
    if (signature.toString() !== '%PDF-') {
      throw new Error(`${relative} is not a PDF. Upload the binary PDF rather than a .txt file or placeholder.`);
    }
  }
}

// dist is generated output only. Refuse to follow a symlink or clean another path.
if (path.dirname(output) !== root || path.basename(output) !== 'dist') {
  throw new Error('Unexpected build output path.');
}
if (fs.existsSync(output)) {
  if (fs.lstatSync(output).isSymbolicLink() || fs.realpathSync(output) !== output) {
    throw new Error('Refusing to replace a linked output directory.');
  }
  fs.rmSync(output, { recursive: true });
}
fs.mkdirSync(output);
for (const name of ['index.html', 'styles.css', 'script.js']) {
  fs.copyFileSync(path.join(root, name), path.join(output, name));
}
fs.cpSync(path.join(root, 'public'), path.join(output, 'public'), { recursive: true });
for (const relative of new Set(linkedFiles)) {
  if (!fs.existsSync(path.join(output, relative))) throw new Error(`Missing built asset: ${relative}`);
}
console.log(`Built dist/: ${new Set(linkedFiles).size} linked assets verified, including the original PDFs.`);
