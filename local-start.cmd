@echo off
setlocal EnableExtensions EnableDelayedExpansion

:: Change to the directory where the script is located
cd /d %~dp0

:: Configure Oracle Instant Client path from .env (ORACLE_DIR=...)
set "ORACLE_DIR="
if exist ".env" (
	for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
		set "KEY=%%~A"
		set "VAL=%%~B"
		if /I "!KEY!"=="ORACLE_DIR" set "ORACLE_DIR=!VAL!"
	)
)

if defined ORACLE_DIR (
	if exist "!ORACLE_DIR!\oci.dll" (
		set "PATH=%PATH%;!ORACLE_DIR!"
		echo Using Oracle Client from ORACLE_DIR: !ORACLE_DIR!
	) else (
		echo [WARN] ORACLE_DIR is set but oci.dll was not found: !ORACLE_DIR!
		echo [WARN] Please fix ORACLE_DIR in .env to your Instant Client folder.
	)
) else (
	echo [WARN] ORACLE_DIR not set in .env.
	echo [WARN] Add: ORACLE_DIR=C:\oracle\instantclient_23_8
)

:: Start Node application
node server.js

set "EXIT_CODE=%ERRORLEVEL%"
endlocal & exit /b %EXIT_CODE%
