; Installs for this person only, so Windows does not ask for an administrator.
Unicode true
!ifdef SMALL
SetCompressor /SOLID lzma
!else
SetCompressor /SOLID zlib
!endif
!include MUI2.nsh
Name "HOMM Town"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\HOMM Town"
RequestExecutionLevel user
!define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\HOMM Town"
!define MUI_ICON "${HERE}/icon.ico"
!define MUI_UNICON "${HERE}/icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\HOMM Town.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Play HOMM Town now"
VIProductVersion "${VER}.0"
VIAddVersionKey ProductName "HOMM Town"
VIAddVersionKey FileDescription "HOMM Town setup"
VIAddVersionKey FileVersion "${VER}"
VIAddVersionKey LegalCopyright ""
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section
  ; a running copy holds its files open
  IfFileExists "$INSTDIR\HOMM Town.exe" 0 fresh
again:
  ClearErrors
  Delete "$INSTDIR\HOMM Town.exe"
  IfErrors 0 fresh
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "HOMM Town is still open. Close it, then press Retry." /SD IDCANCEL IDRETRY again
  Abort
fresh:
  SetOutPath "$INSTDIR"
  File /r "${APP}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\HOMM Town.lnk" "$INSTDIR\HOMM Town.exe"
  CreateShortcut "$SMPROGRAMS\HOMM Town.lnk" "$INSTDIR\HOMM Town.exe"
  WriteRegStr HKCU "${UN}" DisplayName "HOMM Town"
  WriteRegStr HKCU "${UN}" DisplayVersion "${VER}"
  WriteRegStr HKCU "${UN}" DisplayIcon "$INSTDIR\HOMM Town.exe"
  WriteRegStr HKCU "${UN}" UninstallString '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UN}" NoModify 1
  WriteRegDWORD HKCU "${UN}" NoRepair 1
SectionEnd

Section Uninstall
  ; only what this installer put there; story progress stays in %APPDATA%\HOMM Town
  Delete "$DESKTOP\HOMM Town.lnk"
  Delete "$SMPROGRAMS\HOMM Town.lnk"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  !include "${LIST}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${UN}"
SectionEnd
