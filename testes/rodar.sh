#!/usr/bin/env bash
# Checagens antes de publicar. Uso: ./testes/rodar.sh [completo]
# Rápido (padrão, ~1 min): arquivos, telas, abertura e toques em algumas telas.
# Completo (~10 min): também toques em todas as telas, texto grande e jogos.
cd "$(dirname "$0")"; APP=../meu-dia-a-dia-app; PORTA=${PORTA:-8199}; export URL="http://localhost:$PORTA/"; falhas=0
ok() { echo "  ok    $1"; }; ruim() { echo "  FALHA $1"; falhas=$((falhas+1)); }
filtra() { grep -v "agent-proxy\|allowed\|Read tool\|cloudflare\|If a host\|ERR_TUNNEL\|^$"; }

echo "1. Arquivos"
v=$(grep -o "const APP_VERSAO = '[0-9]*'" $APP/app.js | grep -o "[0-9]\+")
[ "$(grep -c "$v" $APP/index.html)" -ge 3 ] && grep -q "const APP = '$v'" $APP/sw.js && ok "versão $v igual em app.js, index.html e sw.js" || ruim "versão diferente entre app.js, index.html e sw.js"
for f in app.js app.css; do h=$(sha1sum $APP/$f | cut -c1-12); m=${f%.*}.min.${f##*.}; head -c 40 $APP/$m 2>/dev/null | grep -q "fonte:$h" && ok "$m em dia com $f" || ruim "$m desatualizado: rode ./compactar.sh"; done
for f in app.js app.min.js sw.js jardim3d.js ilhas3d.js xadrez3d.js; do node --check $APP/$f && ok "$f sem erro de escrita" || ruim "$f com erro de escrita"; done
c=$(python3 -c "s=open('$APP/app.css').read(); print(s.count('{')-s.count('}'))"); [ "$c" = 0 ] && ok "app.css com chaves fechadas" || ruim "app.css com $c chaves abertas"
grep -nE "^(<<<<<<<|>>>>>>>)( |$)" $APP/app.js $APP/app.css $APP/index.html $APP/sw.js >/dev/null && ruim "marcas de conflito (<<<<<<< ou >>>>>>>) em arquivo do app" || ok "nenhuma marca de conflito nos arquivos"
grep -qE "[A-Za-z0-9._%+-]+@gmail\.com" $APP/index.html $APP/app.js $APP/app.css $APP/sw.js $APP/privacidade.html && ruim "e-mail pessoal em arquivo público" || ok "nenhum e-mail pessoal nos arquivos públicos"

python3 -m http.server $PORTA --directory $APP >/dev/null 2>&1 & SRV=$!; trap "kill $SRV 2>/dev/null" EXIT; sleep 1

echo "2. Telas"
r=$(timeout 180 node telas.js 2>&1 | filtra); echo "$r" | grep -q "^erros \[\]" && ok "todas as telas abrem sem erro" || { ruim "erro ao abrir telas"; echo "$r" | tail -3; }

echo "3. Abertura"
r=$(timeout 90 node contas.js 2>&1 | filtra); n=$(echo "$r" | grep -o "^contas [0-9]*/[0-9]*"); echo "$r" | grep -q "^FALHA\|PAGEERR" && { ruim "contas e regras ($n)"; echo "$r" | grep "^FALHA\|PAGEERR" | head -5; } || ok "contas e regras: ${n#contas }"
ms=$(timeout 60 node abertura.js 2>&1 | filtra | awk '/cabeca/{print $1; exit}'); [ -n "$ms" ] && [ "$ms" -lt 1500 ] && ok "tela aparece em ${ms} ms" || ruim "tela demorou (${ms:-nunca} ms)"

echo "4. Toques"
TELAS=inicio,financeiro,habitos,ajustes,mais,manual; [ "$1" = completo ] && TELAS=""
for t in "360 Escuro" "412 Claro"; do r=$(timeout 900 node toques.js $t $TELAS 2>&1 | filtra); n=$(echo "$r" | awk '/^ERROS/{print $2}'); e=$(echo "$r" | grep "^ESTOUROS" | cut -d' ' -f2-)
  [ "$n" = 0 ] && ok "$t: $(echo "$r" | grep -o '[0-9]* toques') sem erro" || { ruim "$t: ${n:-?} erros"; echo "$r" | grep "^  " | head -8; }
  [ "$e" = "{}" ] && ok "$t: nada passando da tela" || { ruim "$t: passando da tela"; echo "  $e" | cut -c1-300; }; done

if [ "$1" = completo ]; then
  echo "5. Texto grande (130%)"; r=$(timeout 300 node corte.js 130 2>&1 | filtra); [ -z "$r" ] && ok "nada cortado" || { echo "$r" | sed 's/^/  aviso /'; }
  echo "6. Formulários"; timeout 120 node formularios.js 2>&1 | filtra | sed 's/^/  /'
  echo "7. Jogos"; r=$(timeout 600 node jogos.js 2>&1 | filtra); echo "$r" | grep -q "^ERROS 0" && ok "23 jogos sem erro" || { ruim "erro em jogos"; echo "$r" | tail -5; }
fi
echo; [ $falhas = 0 ] && echo "Tudo certo." || echo "$falhas falha(s)."; exit $falhas
