; Instalador de oweefly para Windows (NSIS). Se instala solo para tu usuario, sin pedir administrador.
; Uso:  makensis -DVERSION=0.9.4 -DSRC=carpeta -DSALIDA=archivo.exe oweefly.nsi
Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!ifndef VERSION
  !error "Falta -DVERSION"
!endif
!ifndef SRC
  !error "Falta -DSRC"
!endif
!ifndef SALIDA
  !error "Falta -DSALIDA"
!endif
!define CLAVE_DESINSTALAR "Software\Microsoft\Windows\CurrentVersion\Uninstall\oweefly"

Name "oweefly"
OutFile "${SALIDA}"
InstallDir "$LOCALAPPDATA\Programs\oweefly"
InstallDirRegKey HKCU "Software\oweefly" "Dir"
RequestExecutionLevel user
SetCompressor /SOLID lzma

!define MUI_ICON "${SRC}\oweefly.ico"
!define MUI_UNICON "${SRC}\oweefly.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION AbrirOweefly
!define MUI_FINISHPAGE_RUN_TEXT "Abrir oweefly"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "${SRC}\LICENSE"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "English"

Function AbrirOweefly
  Exec '"$INSTDIR\chrome.exe" --user-data-dir="$LOCALAPPDATA\oweefly" --load-extension="$INSTDIR\prueba,$INSTDIR\tema"'
FunctionEnd

Section "oweefly"
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*.*"

  ; Accesos directos. Windows no deja instalar por política extensiones ajenas a la tienda en un equipo que no es de empresa,
  ; así que la extensión de oweefly y el tema se cargan desde la carpeta de instalación. El perfil queda en %LOCALAPPDATA%\oweefly.
  CreateShortcut "$SMPROGRAMS\oweefly.lnk" "$INSTDIR\chrome.exe" '--user-data-dir="$LOCALAPPDATA\oweefly" --load-extension="$INSTDIR\prueba,$INSTDIR\tema"' "$INSTDIR\oweefly.ico"
  CreateShortcut "$DESKTOP\oweefly.lnk" "$INSTDIR\chrome.exe" '--user-data-dir="$LOCALAPPDATA\oweefly" --load-extension="$INSTDIR\prueba,$INSTDIR\tema"' "$INSTDIR\oweefly.ico"

  ; Para cambiar el diseño o el buscador más adelante (con oweefly cerrado)
  CreateShortcut "$SMPROGRAMS\oweefly - Elegir diseño y buscador.lnk" "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "$INSTDIR\herramientas\configurar-inicial.ps1" -Perfil "$LOCALAPPDATA\oweefly" -Forzar' "$INSTDIR\oweefly.ico"

  ; Bienvenida: elegir el diseño y el buscador la primera vez (no en instalaciones silenciosas ni si ya hay perfil)
  ${IfNot} ${Silent}
    ${IfNot} ${FileExists} "$LOCALAPPDATA\oweefly\Default\Preferences"
      ExecWait '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "$INSTDIR\herramientas\configurar-inicial.ps1" -Perfil "$LOCALAPPDATA\oweefly"'
    ${EndIf}
  ${EndIf}

  WriteUninstaller "$INSTDIR\desinstalar.exe"
  WriteRegStr HKCU "Software\oweefly" "Dir" "$INSTDIR"
  WriteRegStr HKCU "${CLAVE_DESINSTALAR}" "DisplayName" "oweefly"
  WriteRegStr HKCU "${CLAVE_DESINSTALAR}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${CLAVE_DESINSTALAR}" "Publisher" "Héctor Martínez (oweeme)"
  WriteRegStr HKCU "${CLAVE_DESINSTALAR}" "DisplayIcon" "$INSTDIR\oweefly.ico"
  WriteRegStr HKCU "${CLAVE_DESINSTALAR}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${CLAVE_DESINSTALAR}" "URLInfoAbout" "https://github.com/oweeme/oweefly"
  WriteRegStr HKCU "${CLAVE_DESINSTALAR}" "UninstallString" '"$INSTDIR\desinstalar.exe"'
  WriteRegStr HKCU "${CLAVE_DESINSTALAR}" "QuietUninstallString" '"$INSTDIR\desinstalar.exe" /S'
  WriteRegDWORD HKCU "${CLAVE_DESINSTALAR}" "NoModify" 1
  WriteRegDWORD HKCU "${CLAVE_DESINSTALAR}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  ; Solo se borra si de verdad es una carpeta de oweefly. El perfil (%LOCALAPPDATA%\oweefly) no se toca.
  ${IfNot} ${FileExists} "$INSTDIR\chrome.exe"
    Abort "No parece una carpeta de oweefly; no se borra nada."
  ${EndIf}
  Delete "$SMPROGRAMS\oweefly.lnk"
  Delete "$DESKTOP\oweefly.lnk"
  Delete "$SMPROGRAMS\oweefly - Elegir diseño y buscador.lnk"
  DeleteRegKey HKCU "${CLAVE_DESINSTALAR}"
  DeleteRegKey HKCU "Software\oweefly"
  RMDir /r "$INSTDIR"
SectionEnd
