import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const sourceDir = path.join(rootDir, 'node_modules', 'three', 'examples', 'jsm', 'libs', 'draco');
const targetDir = path.join(rootDir, 'public', 'draco');
const modelsDir = path.join(rootDir, 'public', 'models');

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`[copy-draco] Source not found: ${src}`);
    return;
  }
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

copyDirRecursive(sourceDir, targetDir);
fs.mkdirSync(modelsDir, { recursive: true });
console.log('[copy-draco] Synced local Three.js Draco decoders to public/draco/ and ensured public/models/ exists.');
