@echo off
cd /d "%~dp0"
if not exist bin mkdir bin
javac -d bin src\inventory\*.java
echo Starting web server... keep this window open.
java -cp bin inventory.WebServer
pause
