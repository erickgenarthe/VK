#!/bin/sh
# Abre o simulador do Videira Kids (precisa do Python 3, que já vem no Mac/Linux)
cd "$(dirname "$0")"
echo "Simulador em: http://localhost:8080/simulador.html  (Ctrl+C para parar)"
( sleep 1; (xdg-open http://localhost:8080/simulador.html || open http://localhost:8080/simulador.html) >/dev/null 2>&1 ) &
python3 -m http.server 8080
