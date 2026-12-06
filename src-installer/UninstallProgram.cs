using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
using Microsoft.Win32;

namespace MiraNovel.Installer
{
    static class UninstallProgram
    {
        [STAThread]
        static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            bool isSilent = false;
            foreach (string arg in args)
            {
                if (arg.Equals("/S", StringComparison.OrdinalIgnoreCase) ||
                    arg.Equals("/SILENT", StringComparison.OrdinalIgnoreCase) ||
                    arg.Equals("/quiet", StringComparison.OrdinalIgnoreCase))
                {
                    isSilent = true;
                }
            }

            if (!isSilent)
            {
                DialogResult dr = MessageBox.Show(
                    "Möchten Sie MiraNovel wirklich vollständig von Ihrem Computer deinstallieren?",
                    "MiraNovel Deinstallation",
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Question
                );

                if (dr != DialogResult.Yes)
                {
                    return;
                }
            }

            try
            {
                string appDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\', '/');

                // Beende laufende Prozesse von MiraNovel
                Process[] procs = Process.GetProcessesByName("MiraNovel");
                foreach (Process p in procs)
                {
                    try { p.Kill(); p.WaitForExit(2000); } catch { }
                }

                // 1. Desktop-Verknüpfung entfernen
                string desktopFolder = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                string desktopLnk = Path.Combine(desktopFolder, "MiraNovel.lnk");
                if (File.Exists(desktopLnk))
                {
                    try { File.Delete(desktopLnk); } catch { }
                }

                // 2. Startmenü-Ordner entfernen
                string programsFolder = Environment.GetFolderPath(Environment.SpecialFolder.Programs);
                string startMenuDir = Path.Combine(programsFolder, "MiraNovel");
                if (Directory.Exists(startMenuDir))
                {
                    try { Directory.Delete(startMenuDir, true); } catch { }
                }
                string startMenuLnk = Path.Combine(programsFolder, "MiraNovel.lnk");
                if (File.Exists(startMenuLnk))
                {
                    try { File.Delete(startMenuLnk); } catch { }
                }

                // 3. Registry Uninstall-Eintrag entfernen
                try
                {
                    using (RegistryKey parent = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall", true))
                    {
                        if (parent != null)
                        {
                            parent.DeleteSubKeyTree("MiraNovel", false);
                        }
                    }
                }
                catch { }

                // 4. Dateiverknüpfung entfernen
                try
                {
                    using (RegistryKey classes = Registry.CurrentUser.OpenSubKey(@"Software\Classes", true))
                    {
                        if (classes != null)
                        {
                            classes.DeleteSubKeyTree(".miranovel", false);
                            classes.DeleteSubKeyTree("MiraNovel.Project", false);
                        }
                    }
                }
                catch { }

                // 5. Selbst-Löschung des Installationsordners im Hintergrund anstoßen
                string cmd = string.Format("/C choice /C Y /N /D Y /T 2 & rmdir /S /Q \"{0}\"", appDir);
                ProcessStartInfo psi = new ProcessStartInfo("cmd.exe", cmd)
                {
                    WindowStyle = ProcessWindowStyle.Hidden,
                    CreateNoWindow = true,
                    UseShellExecute = false
                };
                Process.Start(psi);

                if (!isSilent)
                {
                    MessageBox.Show(
                        "MiraNovel wurde erfolgreich von Ihrem System entfernt.",
                        "Deinstallation abgeschlossen",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Information
                    );
                }
            }
            catch (Exception ex)
            {
                if (!isSilent)
                {
                    MessageBox.Show(
                        "Hinweis bei der Deinstallation: " + ex.Message,
                        "Deinstallation",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Warning
                    );
                }
            }
        }
    }
}
