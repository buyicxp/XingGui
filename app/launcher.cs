using System;
using System.Diagnostics;
using System.Windows.Forms;
using System.IO;
using System.Reflection;
[assembly:AssemblyTitle("星轨歌词")]
[assembly:AssemblyProduct("星轨歌词 · 圣诞树工坊")]
[assembly:AssemblyVersion("1.0.0.0")]
class Launch {
 [STAThread]
 static int Main(string[] args) {
   string root=AppDomain.CurrentDomain.BaseDirectory;
   string app=Path.Combine(root,"app");
   try {
     string python=Path.Combine(app,@"runtime\pythonw.exe");
     if(!File.Exists(python) || !File.Exists(Path.Combine(app,"studio.py")) || !File.Exists(Path.Combine(app,@"ui\scene.js")))
       throw new FileNotFoundException("请将星轨歌词.exe 和 app 文件夹放在同一目录，解压整个文件夹后再运行。");
     bool check=args.Length>0 && args[0]=="--check";
     var psi=new ProcessStartInfo(python,"-B -X utf8 studio.py"+(check?" --check":""));
     psi.WorkingDirectory=app;
     psi.UseShellExecute=false;
     psi.CreateNoWindow=true;
     using (var p=Process.Start(psi)) {
       if(check){p.WaitForExit();return p.ExitCode;}
       if(p.WaitForExit(2200) && p.ExitCode!=0) throw new Exception("启动失败。请检查 app 文件夹是否完整，并查看其中的运行记录.log。");
     }
     return 0;
   } catch(Exception e){
     MessageBox.Show(e.Message,"星轨歌词",MessageBoxButtons.OK,MessageBoxIcon.Warning);
     return 1;
   }
 }
}
