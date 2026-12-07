Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
projectDir = fso.GetParentFolderName(scriptDir)

WshShell.CurrentDirectory = projectDir
WshShell.Run "cmd /c set ELECTRON_RUN_AS_NODE=&& node scripts\launch-electron.cjs", 0, False
