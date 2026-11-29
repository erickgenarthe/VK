@echo off
cd /d "%~dp0"
echo Simulador em: http://localhost:8080/simulador.html  (feche esta janela para parar)
start "" http://localhost:8080/simulador.html
(py -3 -m http.server 8080 || python -m http.server 8080)
