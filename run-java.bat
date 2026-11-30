@echo off
cd /d "%~dp0"
if not exist bin mkdir bin
javac -d bin src\inventory\*.java
java -cp bin inventory.Main
pause
