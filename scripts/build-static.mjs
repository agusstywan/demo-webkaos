import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const distAssetsDir = path.join(distDir, 'assets');
const publicDir = path.join(rootDir, 'public');

const rootFiles = ['index.html', 'admin.html', 'firebase-applet-config.json'];

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distAssetsDir, { recursive: true });

for (const fileName of rootFiles) {
  const src = path.join(rootDir, fileName);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required file for static build: ${fileName}`);
  }
  fs.copyFileSync(src, path.join(distDir, fileName));
}

const publicEntries = fs.readdirSync(publicDir, { withFileTypes: true });
for (const entry of publicEntries) {
  if (entry.isFile() && !entry.name.startsWith('.')) {
    fs.copyFileSync(
      path.join(publicDir, entry.name),
      path.join(distAssetsDir, entry.name)
    );
  }
}

console.log('Static Vercel build created at dist/');
