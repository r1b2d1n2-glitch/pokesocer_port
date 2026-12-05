[Setup]
AppId={{BCF48A61-2E8F-4232-8708-F876B94038AE}
AppName=PokéSoccer Launcher
AppVersion={#BuildVersion}
DefaultDirName={localappdata}\Programs\PokeSoccerLauncher
DefaultGroupName=PokéSoccer Launcher
ArchitecturesAllowed=x64compatible
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=PokeSSoccer-Windows-Setup
UninstallDisplayIcon={app}\pokessocer.exe
SetupIconFile=pokessocer.ico
WizardStyle=modern

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"

[Files]
Source: "..\dist\pokessocer.exe"; DestDir: "{app}"

[Icons]
Name: "{group}\PokéSoccer Launcher"; Filename: "{app}\pokessocer.exe"
Name: "{autodesktop}\PokéSoccer Launcher"; Filename: "{app}\pokessocer.exe"; Tasks: desktopicon
