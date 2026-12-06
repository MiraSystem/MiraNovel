using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

namespace MiraNovel.Installer
{
    public class SetupForm : Form
    {
        private TextBox _txtPath;
        private CheckBox _chkDesktop;
        private CheckBox _chkStartMenu;
        private CheckBox _chkFileAssoc;
        private CheckBox _chkLaunch;
        private Button _btnInstall;
        private Button _btnCancel;
        private ProgressBar _progressBar;
        private Label _lblStatus;
        private Panel _panelStep1;
        private Panel _panelStep2;
        private Panel _panelStep3;
        private string _targetDirectory;

        public SetupForm()
        {
            InitializeComponent();
        }

        private void InitializeComponent()
        {
            this.Text = "MiraNovel Setup";
            this.Size = new Size(580, 460);
            this.FormBorderStyle = FormBorderStyle.FixedDialog;
            this.MaximizeBox = false;
            this.MinimizeBox = true;
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = Color.FromArgb(248, 250, 252);
            this.Font = new Font("Segoe UI", 9F, FontStyle.Regular, GraphicsUnit.Point);

            // Kopfbereich (Header Banner)
            Panel headerPanel = new Panel();
            headerPanel.Dock = DockStyle.Top;
            headerPanel.Height = 85;
            headerPanel.BackColor = Color.FromArgb(30, 41, 59); // Slate-800
            this.Controls.Add(headerPanel);

            Label lblTitle = new Label();
            lblTitle.Text = "MiraNovel Installation";
            lblTitle.Font = new Font("Segoe UI Semibold", 14F, FontStyle.Bold);
            lblTitle.ForeColor = Color.White;
            lblTitle.Location = new Point(24, 18);
            lblTitle.AutoSize = true;
            headerPanel.Controls.Add(lblTitle);

            Label lblSubTitle = new Label();
            lblSubTitle.Text = "Installations-Assistent für MiraNovel v0.1.0 (MiraSystems)";
            lblSubTitle.Font = new Font("Segoe UI", 9F);
            lblSubTitle.ForeColor = Color.FromArgb(203, 213, 225);
            lblSubTitle.Location = new Point(25, 48);
            lblSubTitle.AutoSize = true;
            headerPanel.Controls.Add(lblSubTitle);

            // Container für Panels
            Panel mainContainer = new Panel();
            mainContainer.Dock = DockStyle.Fill;
            mainContainer.Location = new Point(0, 85);
            this.Controls.Add(mainContainer);

            // STEP 1: Konfiguration
            _panelStep1 = new Panel();
            _panelStep1.Dock = DockStyle.Fill;
            mainContainer.Controls.Add(_panelStep1);

            Label lblPathDesc = new Label();
            lblPathDesc.Text = "Zielordner für die Installation auswählen:";
            lblPathDesc.Location = new Point(24, 20);
            lblPathDesc.AutoSize = true;
            _panelStep1.Controls.Add(lblPathDesc);

            string defaultPath = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "MiraNovel");
            _txtPath = new TextBox();
            _txtPath.Text = defaultPath;
            _txtPath.Location = new Point(26, 46);
            _txtPath.Size = new Size(400, 26);
            _panelStep1.Controls.Add(_txtPath);

            Button btnBrowse = new Button();
            btnBrowse.Text = "Durchsuchen...";
            btnBrowse.Location = new Point(434, 44);
            btnBrowse.Size = new Size(110, 28);
            btnBrowse.Click += delegate
            {
                using (FolderBrowserDialog fbd = new FolderBrowserDialog())
                {
                    fbd.SelectedPath = _txtPath.Text;
                    if (fbd.ShowDialog() == DialogResult.OK)
                    {
                        _txtPath.Text = Path.Combine(fbd.SelectedPath, "MiraNovel");
                    }
                }
            };
            _panelStep1.Controls.Add(btnBrowse);

            GroupBox grpOptions = new GroupBox();
            grpOptions.Text = "Optionen";
            grpOptions.Location = new Point(26, 92);
            grpOptions.Size = new Size(518, 140);
            _panelStep1.Controls.Add(grpOptions);

            _chkDesktop = new CheckBox();
            _chkDesktop.Text = "Desktop-Verknüpfung erstellen";
            _chkDesktop.Checked = true;
            _chkDesktop.Location = new Point(20, 30);
            _chkDesktop.AutoSize = true;
            grpOptions.Controls.Add(_chkDesktop);

            _chkStartMenu = new CheckBox();
            _chkStartMenu.Text = "Startmenü-Eintrag erstellen";
            _chkStartMenu.Checked = true;
            _chkStartMenu.Location = new Point(20, 64);
            _chkStartMenu.AutoSize = true;
            grpOptions.Controls.Add(_chkStartMenu);

            _chkFileAssoc = new CheckBox();
            _chkFileAssoc.Text = "MiraNovel mit .miranovel Projektdateien verknüpfen";
            _chkFileAssoc.Checked = true;
            _chkFileAssoc.Location = new Point(20, 98);
            _chkFileAssoc.AutoSize = true;
            grpOptions.Controls.Add(_chkFileAssoc);

            Panel bottomBar1 = new Panel();
            bottomBar1.Dock = DockStyle.Bottom;
            bottomBar1.Height = 60;
            bottomBar1.BackColor = Color.FromArgb(241, 245, 249);
            _panelStep1.Controls.Add(bottomBar1);

            _btnCancel = new Button();
            _btnCancel.Text = "Abbrechen";
            _btnCancel.Location = new Point(440, 16);
            _btnCancel.Size = new Size(100, 30);
            _btnCancel.Click += delegate { this.Close(); };
            bottomBar1.Controls.Add(_btnCancel);

            _btnInstall = new Button();
            _btnInstall.Text = "Installieren";
            _btnInstall.BackColor = Color.FromArgb(14, 165, 233);
            _btnInstall.ForeColor = Color.White;
            _btnInstall.FlatStyle = FlatStyle.Flat;
            _btnInstall.FlatAppearance.BorderSize = 0;
            _btnInstall.Font = new Font("Segoe UI Semibold", 9F, FontStyle.Bold);
            _btnInstall.Location = new Point(328, 16);
            _btnInstall.Size = new Size(104, 30);
            _btnInstall.Click += StartInstallation;
            bottomBar1.Controls.Add(_btnInstall);

            // STEP 2: Fortschritt
            _panelStep2 = new Panel();
            _panelStep2.Dock = DockStyle.Fill;
            _panelStep2.Visible = false;
            mainContainer.Controls.Add(_panelStep2);

            _lblStatus = new Label();
            _lblStatus.Text = "Installation wird vorbereitet...";
            _lblStatus.Location = new Point(30, 60);
            _lblStatus.AutoSize = true;
            _panelStep2.Controls.Add(_lblStatus);

            _progressBar = new ProgressBar();
            _progressBar.Location = new Point(30, 95);
            _progressBar.Size = new Size(510, 26);
            _progressBar.Style = ProgressBarStyle.Marquee;
            _progressBar.MarqueeAnimationSpeed = 30;
            _panelStep2.Controls.Add(_progressBar);

            // STEP 3: Fertiggestellt
            _panelStep3 = new Panel();
            _panelStep3.Dock = DockStyle.Fill;
            _panelStep3.Visible = false;
            mainContainer.Controls.Add(_panelStep3);

            Label lblDoneTitle = new Label();
            lblDoneTitle.Text = "Installation erfolgreich!";
            lblDoneTitle.Font = new Font("Segoe UI Semibold", 13F, FontStyle.Bold);
            lblDoneTitle.ForeColor = Color.FromArgb(15, 23, 42);
            lblDoneTitle.Location = new Point(30, 35);
            lblDoneTitle.AutoSize = true;
            _panelStep3.Controls.Add(lblDoneTitle);

            Label lblDoneDesc = new Label();
            lblDoneDesc.Text = "MiraNovel wurde erfolgreich auf Ihrem Computer eingerichtet.\nSie können die App nun sofort nutzen.";
            lblDoneDesc.Location = new Point(32, 75);
            lblDoneDesc.Size = new Size(500, 50);
            _panelStep3.Controls.Add(lblDoneDesc);

            _chkLaunch = new CheckBox();
            _chkLaunch.Text = "MiraNovel jetzt starten";
            _chkLaunch.Checked = true;
            _chkLaunch.Font = new Font("Segoe UI Semibold", 9.5F);
            _chkLaunch.Location = new Point(34, 140);
            _chkLaunch.AutoSize = true;
            _panelStep3.Controls.Add(_chkLaunch);

            Panel bottomBar3 = new Panel();
            bottomBar3.Dock = DockStyle.Bottom;
            bottomBar3.Height = 60;
            bottomBar3.BackColor = Color.FromArgb(241, 245, 249);
            _panelStep3.Controls.Add(bottomBar3);

            Button btnFinish = new Button();
            btnFinish.Text = "Fertigstellen";
            btnFinish.BackColor = Color.FromArgb(14, 165, 233);
            btnFinish.ForeColor = Color.White;
            btnFinish.FlatStyle = FlatStyle.Flat;
            btnFinish.FlatAppearance.BorderSize = 0;
            btnFinish.Font = new Font("Segoe UI Semibold", 9F, FontStyle.Bold);
            btnFinish.Location = new Point(434, 16);
            btnFinish.Size = new Size(110, 30);
            btnFinish.Click += delegate
            {
                if (_chkLaunch.Checked && File.Exists(Path.Combine(_targetDirectory, "MiraNovel.exe")))
                {
                    Process.Start(Path.Combine(_targetDirectory, "MiraNovel.exe"));
                }
                this.Close();
            };
            bottomBar3.Controls.Add(btnFinish);
        }

        private void StartInstallation(object sender, EventArgs e)
        {
            _targetDirectory = _txtPath.Text.Trim();
            if (string.IsNullOrEmpty(_targetDirectory))
            {
                MessageBox.Show("Bitte wählen Sie einen gültigen Zielordner aus.", "Fehler", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            _panelStep1.Visible = false;
            _panelStep2.Visible = true;

            Thread worker = new Thread(ExecuteInstall);
            worker.IsBackground = true;
            worker.Start();
        }

        private void ExecuteInstall()
        {
            try
            {
                SetStatus("Erstelle Verzeichnisse...");
                if (!Directory.Exists(_targetDirectory))
                {
                    Directory.CreateDirectory(_targetDirectory);
                }

                SetStatus("Kopiere Programmdateien...");
                // Entpacke eingebettete Nutzlast app.zip
                Assembly asm = Assembly.GetExecutingAssembly();
                using (Stream stream = asm.GetManifestResourceStream("app.zip"))
                {
                    if (stream != null)
                    {
                        using (ZipArchive archive = new ZipArchive(stream, ZipArchiveMode.Read))
                        {
                            foreach (ZipArchiveEntry entry in archive.Entries)
                            {
                                string destFile = Path.Combine(_targetDirectory, entry.FullName);
                                string destDir = Path.GetDirectoryName(destFile);
                                if (!Directory.Exists(destDir)) Directory.CreateDirectory(destDir);

                                if (!string.IsNullOrEmpty(entry.Name))
                                {
                                    entry.ExtractToFile(destFile, true);
                                }
                            }
                        }
                    }
                    else
                    {
                        // Falls lokal als app.zip vorhanden
                        string localZip = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app.zip");
                        if (File.Exists(localZip))
                        {
                            ZipFile.ExtractToDirectory(localZip, _targetDirectory);
                        }
                    }
                }

                string exePath = Path.Combine(_targetDirectory, "MiraNovel.exe");
                string uninstallerPath = Path.Combine(_targetDirectory, "uninstall.exe");

                SetStatus("Erstelle Verknüpfungen...");
                // Desktop Shortcut
                if (_chkDesktop.Checked)
                {
                    string desktopFolder = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                    string shortcutPath = Path.Combine(desktopFolder, "MiraNovel.lnk");
                    CreateShortcut(shortcutPath, exePath, _targetDirectory, "MiraNovel - Professionelles Schreibprogramm");
                }

                // Startmenü Shortcut
                if (_chkStartMenu.Checked)
                {
                    string programsFolder = Environment.GetFolderPath(Environment.SpecialFolder.Programs);
                    string menuFolder = Path.Combine(programsFolder, "MiraNovel");
                    if (!Directory.Exists(menuFolder)) Directory.CreateDirectory(menuFolder);

                    string shortcutPath = Path.Combine(menuFolder, "MiraNovel.lnk");
                    CreateShortcut(shortcutPath, exePath, _targetDirectory, "MiraNovel");

                    if (File.Exists(uninstallerPath))
                    {
                        string uninstShortcut = Path.Combine(menuFolder, "MiraNovel Deinstallieren.lnk");
                        CreateShortcut(uninstShortcut, uninstallerPath, _targetDirectory, "MiraNovel Deinstallieren");
                    }
                }

                SetStatus("Registriere Anwendung...");
                // Registry Uninstall Eintragen
                RegisterInUninstall(exePath, uninstallerPath);

                // Dateiendungs-Verknüpfung
                if (_chkFileAssoc.Checked)
                {
                    RegisterFileAssociation(exePath);
                }

                Thread.Sleep(500);

                this.Invoke((MethodInvoker)delegate
                {
                    _panelStep2.Visible = false;
                    _panelStep3.Visible = true;
                });
            }
            catch (Exception ex)
            {
                this.Invoke((MethodInvoker)delegate
                {
                    MessageBox.Show("Fehler während der Installation:\n\n" + ex.Message, "Installationsfehler", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    _panelStep2.Visible = false;
                    _panelStep1.Visible = true;
                });
            }
        }

        private void SetStatus(string text)
        {
            if (this.InvokeRequired)
            {
                this.Invoke((MethodInvoker)delegate { _lblStatus.Text = text; });
            }
            else
            {
                _lblStatus.Text = text;
            }
        }

        public static void CreateShortcut(string shortcutPath, string targetPath, string workingDir, string description)
        {
            try
            {
                Type shellType = Type.GetTypeFromProgID("WScript.Shell");
                if (shellType == null) return;
                object shell = Activator.CreateInstance(shellType);
                object shortcut = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { shortcutPath });
                Type scType = shortcut.GetType();
                scType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, shortcut, new object[] { targetPath });
                scType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, shortcut, new object[] { workingDir });
                scType.InvokeMember("Description", BindingFlags.SetProperty, null, shortcut, new object[] { description });
                scType.InvokeMember("IconLocation", BindingFlags.SetProperty, null, shortcut, new object[] { targetPath + ",0" });
                scType.InvokeMember("Save", BindingFlags.InvokeMethod, null, shortcut, null);
            }
            catch { }
        }

        private void RegisterInUninstall(string exePath, string uninstallerPath)
        {
            try
            {
                using (RegistryKey uninstKey = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\MiraNovel"))
                {
                    if (uninstKey != null)
                    {
                        uninstKey.SetValue("DisplayName", "MiraNovel");
                        uninstKey.SetValue("DisplayVersion", "0.1.0");
                        uninstKey.SetValue("Publisher", "MiraSystems");
                        uninstKey.SetValue("InstallLocation", _targetDirectory);
                        uninstKey.SetValue("DisplayIcon", exePath + ",0");
                        uninstKey.SetValue("UninstallString", "\"" + uninstallerPath + "\"");
                        uninstKey.SetValue("QuietUninstallString", "\"" + uninstallerPath + "\" /S");
                        uninstKey.SetValue("NoModify", 1, RegistryValueKind.DWord);
                        uninstKey.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                    }
                }
            }
            catch { }
        }

        public static void RegisterFileAssociation(string exePath)
        {
            try
            {
                using (RegistryKey extKey = Registry.CurrentUser.CreateSubKey(@"Software\Classes\.miranovel"))
                {
                    if (extKey != null)
                    {
                        extKey.SetValue("", "MiraNovel.Project");
                    }
                }

                using (RegistryKey progKey = Registry.CurrentUser.CreateSubKey(@"Software\Classes\MiraNovel.Project"))
                {
                    if (progKey != null)
                    {
                        progKey.SetValue("", "MiraNovel Roman-Projekt");
                        using (RegistryKey iconKey = progKey.CreateSubKey("DefaultIcon"))
                        {
                            if (iconKey != null) iconKey.SetValue("", exePath + ",0");
                        }
                        using (RegistryKey cmdKey = progKey.CreateSubKey(@"shell\open\command"))
                        {
                            if (cmdKey != null) cmdKey.SetValue("", "\"" + exePath + "\" \"%1\"");
                        }
                    }
                }
            }
            catch { }
        }
    }

    static class Program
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

            if (isSilent)
            {
                PerformSilentInstall();
                return;
            }

            Application.Run(new SetupForm());
        }

        private static void PerformSilentInstall()
        {
            try
            {
                string targetDirectory = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "MiraNovel");
                if (!Directory.Exists(targetDirectory)) Directory.CreateDirectory(targetDirectory);

                Assembly asm = Assembly.GetExecutingAssembly();
                using (Stream stream = asm.GetManifestResourceStream("app.zip"))
                {
                    if (stream != null)
                    {
                        using (ZipArchive archive = new ZipArchive(stream, ZipArchiveMode.Read))
                        {
                            foreach (ZipArchiveEntry entry in archive.Entries)
                            {
                                string destFile = Path.Combine(targetDirectory, entry.FullName);
                                string destDir = Path.GetDirectoryName(destFile);
                                if (!Directory.Exists(destDir)) Directory.CreateDirectory(destDir);
                                if (!string.IsNullOrEmpty(entry.Name)) entry.ExtractToFile(destFile, true);
                            }
                        }
                    }
                }

                string exePath = Path.Combine(targetDirectory, "MiraNovel.exe");
                string uninstallerPath = Path.Combine(targetDirectory, "uninstall.exe");

                string desktopFolder = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                SetupForm.CreateShortcut(Path.Combine(desktopFolder, "MiraNovel.lnk"), exePath, targetDirectory, "MiraNovel");

                string programsFolder = Environment.GetFolderPath(Environment.SpecialFolder.Programs);
                string menuFolder = Path.Combine(programsFolder, "MiraNovel");
                if (!Directory.Exists(menuFolder)) Directory.CreateDirectory(menuFolder);
                SetupForm.CreateShortcut(Path.Combine(menuFolder, "MiraNovel.lnk"), exePath, targetDirectory, "MiraNovel");

                using (RegistryKey uninstKey = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\MiraNovel"))
                {
                    if (uninstKey != null)
                    {
                        uninstKey.SetValue("DisplayName", "MiraNovel");
                        uninstKey.SetValue("DisplayVersion", "0.1.0");
                        uninstKey.SetValue("Publisher", "MiraSystems");
                        uninstKey.SetValue("InstallLocation", targetDirectory);
                        uninstKey.SetValue("DisplayIcon", exePath + ",0");
                        uninstKey.SetValue("UninstallString", "\"" + uninstallerPath + "\"");
                    }
                }

                SetupForm.RegisterFileAssociation(exePath);
            }
            catch { }
        }
    }
}
