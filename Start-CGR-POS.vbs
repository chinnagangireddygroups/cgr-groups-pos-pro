Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "D:\CGR-Groups-POS-Pro"
WshShell.Run "cmd /c set DATABASE_URL=postgresql://postgres:1010@localhost:5432/cgr_pos && npx tsx server.ts", 0, False
WScript.Sleep 2500
WshShell.Run "http://localhost:4000", 1, False
