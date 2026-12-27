import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const distIndexPath = path.join(distDir, 'index.html');

const outFlagIndex = process.argv.indexOf('--out');
const outRelPath =
  outFlagIndex !== -1 && process.argv[outFlagIndex + 1]
    ? process.argv[outFlagIndex + 1]
    : 'mada-treatment.html';
const outPath = path.resolve(rootDir, outRelPath);

const stripKeys = process.argv.includes('--strip-keys');

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.gif') return 'image/gif';
  return 'application/octet-stream';
}

function toDataUri(filePath) {
  const mime = getMimeType(filePath);
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

if (!fs.existsSync(distIndexPath)) {
  console.error('dist/index.html tidak ditemukan. Jalankan "npm run build" terlebih dahulu.');
  process.exit(1);
}

let html = fs.readFileSync(distIndexPath, 'utf8');

// 1. Inline all local stylesheet <link rel="stylesheet" href="..."> tags
html = html.replace(
  /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi,
  (match, href) => {
    if (/^https?:\/\//i.test(href) || href.startsWith('data:')) {
      return match;
    }
    const cleanHref = href.replace(/^\.\//, '').replace(/^\//, '');
    const cssPath = path.join(distDir, cleanHref);
    if (!fs.existsSync(cssPath)) {
      console.warn(`CSS tidak ditemukan: ${cssPath}`);
      return match;
    }
    let css = fs.readFileSync(cssPath, 'utf8');
    css = css.replace(/<\/style/gi, '<\\/style');
    return `<style>\n${css}\n</style>`;
  }
);

// 1b. Inline local favicon <link rel="icon" href="..."> tags as data URIs
html = html.replace(
  /<link\b[^>]*rel=["']icon["'][^>]*href=["']([^"']+)["'][^>]*>/gi,
  (match, href) => {
    if (/^https?:\/\//i.test(href) || href.startsWith('data:')) {
      return match;
    }
    const cleanHref = href.replace(/^\.\//, '').replace(/^\//, '');
    const iconDistPath = path.join(distDir, cleanHref);
    const iconPublicPath = path.join(rootDir, 'public', cleanHref);
    const resolvedIcon = fs.existsSync(iconDistPath) ? iconDistPath : iconPublicPath;
    if (!fs.existsSync(resolvedIcon)) {
      return match;
    }
    const mime = getMimeType(resolvedIcon);
    return `<link rel="icon" type="${mime}" href="${toDataUri(resolvedIcon)}" />`;
  }
);

// 2. Collect local JS <script type="module" src="..."> tags and prepare inline classic script
const inlinedScripts = [];
html = html.replace(
  /<script\b[^>]*type=["']module["'][^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi,
  (match, src) => {
    if (/^https?:\/\//i.test(src) || src.startsWith('data:')) {
      return match;
    }
    const cleanSrc = src.replace(/^\.\//, '').replace(/^\//, '');
    const jsPath = path.join(distDir, cleanSrc);
    if (!fs.existsSync(jsPath)) {
      console.warn(`JS tidak ditemukan: ${jsPath}`);
      return match;
    }
    let js = fs.readFileSync(jsPath, 'utf8');

    // Inline Vite/Rolldown new URL("asset.jpg" | 'asset.jpg' | `asset.jpg`, import.meta.url).href references
    js = js.replace(
      /new URL\((["'`])([^"'`]+)\1\s*,\s*import\.meta\.url\)\.href/g,
      (urlMatch, _quote, assetName) => {
        const assetPath = path.join(path.dirname(jsPath), assetName);
        if (!fs.existsSync(assetPath)) {
          console.warn(`Asset gambar tidak ditemukan: ${assetPath}`);
          return urlMatch;
        }
        return JSON.stringify(toDataUri(assetPath));
      }
    );

    // Inline /assets/aistudio/... public poster images as base64 data URIs
    const postersDir = path.join(rootDir, 'public', 'assets', 'aistudio');
    if (fs.existsSync(postersDir)) {
      for (const file of fs.readdirSync(postersDir)) {
        const fullPosterPath = path.join(postersDir, file);
        if (!fs.statSync(fullPosterPath).isFile()) continue;
        const webPath = `/assets/aistudio/${file}`;
        if (js.includes(webPath)) {
          const dataUri = toDataUri(fullPosterPath);
          js = js.split(webPath).join(dataUri);
        }
      }
    }

    // Optionally scrub embedded Google Maps API key for public standalone HTML files
    if (stripKeys) {
      js = js.replace(/AIza[0-9A-Za-z_-]{30,}/g, '');
    }

    // Ensure no remaining raw import.meta breaks classic <script>
    if (js.includes('import.meta')) {
      console.warn('Peringatan: masih ditemukan referensi import.meta di bundle JS.');
    }

    // Validate JS syntax before embedding
    const wrappedJs = `(function(){\n${js}\n})();`;
    try {
      new vm.Script(wrappedJs, { filename: path.basename(jsPath) });
    } catch (err) {
      console.error('Gagal memvalidasi sintaks JS inline:', err);
      process.exit(1);
    }

    const safeJs = wrappedJs.replace(/<\/script/gi, '<\\/script');
    inlinedScripts.push(safeJs);
    return '';
  }
);

if (inlinedScripts.length === 0) {
  console.error('Tidak ada script module lokal yang ditemukan di dist/index.html.');
  process.exit(1);
}

// Place inline scripts right before </body> so #root already exists
const scriptTags = inlinedScripts.map((code) => `<script>${code}</script>`).join('\n');
if (/<\/body>/i.test(html)) {
  html = html.replace(/<\/body>/i, () => `${scriptTags}\n</body>`);
} else {
  html += `\n${scriptTags}\n`;
}

// Ensure output directory exists and write single HTML file
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');

const sizeMb = (Buffer.byteLength(html, 'utf8') / (1024 * 1024)).toFixed(2);
console.log(`Single HTML berhasil dibuat: ${outPath} (${sizeMb} MB)`);
