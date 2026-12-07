@echo off
cd /d "%~dp0"
if not exist bin mkdir bin
javac -cp "lib\*" -d bin src\inventory\*.java
echo Starting web server... keep this window open.
java -cp "bin;lib\*" inventory.WebServer
pause
