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
!define ID "kmnjoeidihghljjfipmhkcbfhhoblpnm"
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
  Exec '"$INSTDIR\chrome.exe" --user-data-dir="$LOCALAPPDATA\oweefly" --load-extension="$INSTDIR\tema"'
FunctionEnd

; Convierte C:\Users\Ana Pérez\x en C:/Users/Ana%20Pérez/x (para una dirección file:///)
Function UrlDeRuta
  Exch $0
  Push $1
  Push $2
  Push $3
  StrCpy $2 ""
  StrCpy $3 0
  ${Do}
    StrCpy $1 $0 1 $3
    ${If} $1 == ""
      ${Break}
    ${ElseIf} $1 == "\"
      StrCpy $2 "$2/"
    ${ElseIf} $1 == " "
      StrCpy $2 "$2%20"
    ${Else}
      StrCpy $2 "$2$1"
    ${EndIf}
    IntOp $3 $3 + 1
  ${Loop}
  StrCpy $0 $2
  Pop $3
  Pop $2
  Pop $1
  Exch $0
FunctionEnd

Section "oweefly"
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*.*"

  ; Extensión fija: el navegador la instala por política y no hay botón para quitarla.
  Push "$INSTDIR"
  Call UrlDeRuta
  Pop $0
  FileOpen $1 "$INSTDIR\actualizacion.xml" w
  FileWrite $1 "<?xml version='1.0' encoding='UTF-8'?>$\r$\n"
  FileWrite $1 "<gupdate xmlns='http://www.google.com/update2/response' protocol='2.0'>$\r$\n"
  FileWrite $1 "  <app appid='${ID}'>$\r$\n"
  FileWrite $1 "    <updatecheck codebase='file:///$0/oweefly.crx' version='${VERSION}'/>$\r$\n"
  FileWrite $1 "  </app>$\r$\n"
  FileWrite $1 "</gupdate>$\r$\n"
  FileClose $1
  WriteRegStr HKCU "Software\Policies\Chromium" "ExtensionSettings" '{"${ID}":{"installation_mode":"force_installed","update_url":"file:///$0/actualizacion.xml?v=${VERSION}","override_update_url":true,"toolbar_pin":"force_pinned"}}'

  ; Accesos directos (el perfil queda en %LOCALAPPDATA%\oweefly; solo el tema se carga a mano)
  CreateShortcut "$SMPROGRAMS\oweefly.lnk" "$INSTDIR\chrome.exe" '--user-data-dir="$LOCALAPPDATA\oweefly" --load-extension="$INSTDIR\tema"' "$INSTDIR\oweefly.ico"
  CreateShortcut "$DESKTOP\oweefly.lnk" "$INSTDIR\chrome.exe" '--user-data-dir="$LOCALAPPDATA\oweefly" --load-extension="$INSTDIR\tema"' "$INSTDIR\oweefly.ico"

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
  DeleteRegValue HKCU "Software\Policies\Chromium" "ExtensionSettings"
  DeleteRegKey /ifempty HKCU "Software\Policies\Chromium"
  Delete "$SMPROGRAMS\oweefly.lnk"
  Delete "$DESKTOP\oweefly.lnk"
  DeleteRegKey HKCU "${CLAVE_DESINSTALAR}"
  DeleteRegKey HKCU "Software\oweefly"
  RMDir /r "$INSTDIR"
SectionEnd
