@echo off
rem Build KurlyReviewAnalyzer.exe with PyInstaller
cd /d "%~dp0"
python -m pip install -r requirements-desktop.txt pyinstaller
if not exist icon.ico python make_icon.py
python -m PyInstaller --noconfirm --clean --onefile --windowed ^
  --name KurlyReviewAnalyzer ^
  --icon icon.ico ^
  --add-data "icon.ico;." ^
  --exclude-module tkinter --exclude-module PyQt5 --exclude-module PySide6 ^
  --exclude-module IPython --exclude-module notebook --exclude-module scipy ^
  app.py
echo.
echo Done: dist\KurlyReviewAnalyzer.exe
