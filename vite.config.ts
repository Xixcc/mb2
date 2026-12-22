import { defineConfig } from 'vite';

const SEARCH =
  'Yumak oyununun test sayfası: tek dokunuşla bir kediyi yumaktan yumağa fırlatıp yükselen sudan kaçırırsın. ' +
  'Renkli çizgi film görünümlü mobil arcade oyunu; yandaki TEST panelinden hız ve zorluk denenir.';

export default defineConfig(({ mode }) => ({
  base: './',
  build: { target: 'es2022', outDir: 'dist' },
  plugins:
    mode === 'playtest'
      ? [
          {
            name: 'playtest-meta',
            transformIndexHtml: (html: string) =>
              html.replace(
                '<title>Yumak</title>',
                `<title>Yumak Test</title>\n    <meta name="claude:search" content="${SEARCH}" />`,
              ),
          },
        ]
      : [],
}));
