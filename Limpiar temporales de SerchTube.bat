@echo off
setlocal
rem ============================================================================
rem  SerchTube Music - Limpieza manual de temporales
rem
rem  Borra SOLO archivos regenerables:
rem    - Temporales del sistema sin cambios en los ultimos 7 dias.
rem    - Restos propios de SerchTube en %TEMP%.
rem    - Cache de los perfiles dedicados SerchTubeEdge*.
rem    - Logs de mas de 30 dias.
rem
rem  No toca documentos, descargas, cookies, historial, contrasenas ni el
rem  perfil personal del navegador.
rem
rem  Opciones utiles:
rem    --dry-run        Simular sin borrar nada
rem    --days 14        Solo archivos de mas de 14 dias
rem    --max-seconds 300  Dar mas tiempo a la limpieza
rem ============================================================================
cd /d "%~dp0"

set "NODO=node"
if exist "%~dp0node.exe" set "NODO=%~dp0node.exe"

"%NODO%" "%~dp0scripts\limpiar-temporales.mjs" --days 7 --max-seconds 600 %*
if errorlevel 1 (
  echo.
  echo No se pudo ejecutar la limpieza. Comprueba que Node.js este instalado.
  pause
  goto :fin
)

echo.
echo Listo. El detalle quedo en logs\limpieza.log
pause
:fin
endlocal
