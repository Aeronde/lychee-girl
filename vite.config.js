import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

const license = readFileSync(new URL('./THREE-LICENSE.txt', import.meta.url), 'utf8');

// The production HTML embeds all CSS, Three.js, controls and scene data.
// An ordinary script also works when the document is opened via file://.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 120000,
    chunkSizeWarningLimit: 1024,
    rollupOptions: { output: { inlineDynamicImports: true } }
  },
  plugins: [{
    name: 'standalone-viewer',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = bundle['index.html'];
      const assets = Object.values(bundle);
      const main = assets.find(a => a.type === 'chunk' && a.isEntry);
      const css = assets.find(a => a.fileName.endsWith('.css'));
      if (!html || !main || !css) throw new Error('Missing entry HTML, stylesheet or script');
      const script = main.code.replace(/<\/script/gi, '<\\/script');
      html.source = html.source
        .replace(/<script[^>]*src="[^"]+\.js"[^>]*><\/script>/, '')
        .replace(/<link[^>]*href="[^"]+\.css"[^>]*>/, () => '<style>' + css.source + '</style>')
        .replace('</body>', () => '<script>/*! Three.js, OrbitControls and MarchingCubes\n' +
          license + '*/\n' + script + '</script>\n</body>');
      delete bundle[main.fileName];
      delete bundle[css.fileName];
    }
  }]
});
