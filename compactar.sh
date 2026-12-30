#!/usr/bin/env bash
# Gera app.min.js e app.min.css (o que o app carrega) a partir de app.js e app.css.
# Rode antes de publicar; os testes avisam se ficou desatualizado.
set -e; cd "$(dirname "$0")/meu-dia-a-dia-app"
ESB="npx --yes esbuild@0.25.10"
hj=$(sha1sum app.js | cut -c1-12); hc=$(sha1sum app.css | cut -c1-12)
$ESB app.js --minify --legal-comments=none --charset=utf8 --log-level=warning --banner:js="/*fonte:$hj*/" --outfile=app.min.js
$ESB app.css --minify --legal-comments=none --charset=utf8 --log-level=warning --loader:.css=css --banner:css="/*fonte:$hc*/" --outfile=app.min.css
echo "app.min.js $(wc -c < app.min.js) bytes (de $(wc -c < app.js)) · app.min.css $(wc -c < app.min.css) bytes (de $(wc -c < app.css))"
