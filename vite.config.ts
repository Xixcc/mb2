import { defineConfig } from 'vite';

const SEARCH =
  'Dürümcü oyununun test sayfası: gece tezgâhında sıradaki müşterilerin dürüm siparişlerini tek parmakla yetiştirirsin. ' +
  'Renkli çizgi film görünümlü hızlı servis oyunu; yandaki TEST panelinden gün ve zorluk denenir.';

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
                '<title>Dürümcü</title>',
                `<title>Dürümcü Test</title>\n    <meta name="claude:search" content="${SEARCH}" />`,
              ),
          },
        ]
      : [],
}));
