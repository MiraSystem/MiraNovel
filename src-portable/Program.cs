using System;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Threading;
using System.Diagnostics;
using System.Windows.Forms;

namespace MiraNovel.Portable
{
    internal class SplashForm : Form
    {
        public SplashForm(Image image)
        {
            this.FormBorderStyle = FormBorderStyle.None;
            this.StartPosition = FormStartPosition.CenterScreen;
            this.ShowInTaskbar = false;
            this.TopMost = true;
            this.BackColor = Color.FromArgb(15, 23, 42); // slate-900
            this.DoubleBuffered = true;

            Screen screen = Screen.PrimaryScreen;
            int maxW = (int)(screen.WorkingArea.Width * 0.75);
            int maxH = (int)(screen.WorkingArea.Height * 0.75);

            int targetW = image.Width;
            int targetH = image.Height;

            if (targetW > maxW || targetH > maxH)
            {
                float ratioW = (float)maxW / targetW;
                float ratioH = (float)maxH / targetH;
                float ratio = Math.Min(ratioW, ratioH);
                targetW = (int)(targetW * ratio);
                targetH = (int)(targetH * ratio);
            }
            else if (targetW > 960)
            {
                float ratio = 960f / targetW;
                targetW = 960;
                targetH = (int)(targetH * ratio);
            }

            this.ClientSize = new Size(targetW, targetH);
            this.BackgroundImage = new Bitmap(image, targetW, targetH);
            this.BackgroundImageLayout = ImageLayout.Stretch;
        }

        protected override bool ShowWithoutActivation
        {
            get { return true; }
        }
    }

    static class Program
    {
        private static HttpListener _listener;
        private static string _tempDistDir;
        private static volatile bool _isRunning = true;
        private static DateTime _lastHeartbeat = DateTime.UtcNow;

        [STAThread]
        static void Main(string[] args)
        {
            SplashForm splash = null;
            Thread splashThread = null;
            Stopwatch startupWatch = Stopwatch.StartNew();

            try
            {
                // 1. Starte Splashscreen sofort
                Image splashImg = LoadSplashImage();
                if (splashImg != null)
                {
                    splashThread = new Thread(delegate()
                    {
                        try
                        {
                            splash = new SplashForm(splashImg);
                            Application.Run(splash);
                        }
                        catch { }
                    });
                    splashThread.SetApartmentState(ApartmentState.STA);
                    splashThread.IsBackground = true;
                    splashThread.Start();
                }

                // 2. Extrahiere dist.zip in temporäres Verzeichnis
                string tempRoot = Path.GetTempPath();
                _tempDistDir = Path.Combine(tempRoot, "MiraNovel-Portable-" + Guid.NewGuid().ToString("N"));
                Directory.CreateDirectory(_tempDistDir);
                AppDomain.CurrentDomain.ProcessExit += delegate { Cleanup(); };

                Assembly asm = Assembly.GetExecutingAssembly();
                using (Stream stream = asm.GetManifestResourceStream("dist.zip"))
                {
                    if (stream == null)
                    {
                        string localZip = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "dist.zip");
                        if (File.Exists(localZip))
                        {
                            ZipFile.ExtractToDirectory(localZip, _tempDistDir);
                        }
                        else
                        {
                            throw new FileNotFoundException("Die eingebettete dist.zip-Ressource wurde nicht gefunden.");
                        }
                    }
                    else
                    {
                        using (ZipArchive archive = new ZipArchive(stream, ZipArchiveMode.Read))
                        {
                            archive.ExtractToDirectory(_tempDistDir);
                        }
                    }
                }

                // Suche Wörterbücher im nebenliegenden Dict/ bzw. resources/dict/ Ordner
                try
                {
                    string baseDir = AppDomain.CurrentDomain.BaseDirectory;
                    string[] dictCandidates = new string[]
                    {
                        Path.Combine(baseDir, "Dict", "tr", "dilek_tr.db"),
                        Path.Combine(baseDir, "Dict", "dilek_tr.db"),
                        Path.Combine(baseDir, "resources", "dict", "tr", "dilek_tr.db"),
                        Path.Combine(baseDir, "resources", "dictionaries", "dilek_tr.db")
                    };
                    foreach (string cand in dictCandidates)
                    {
                        if (File.Exists(cand))
                        {
                            Environment.SetEnvironmentVariable("MIRANOVEL_DILEK_DB", cand);
                            break;
                        }
                    }
                }
                catch { }

                // 3. Starte robusten HttpListener
                _listener = new HttpListener();
                int port = StartListener(_listener);
                string prefix = string.Format("http://127.0.0.1:{0}/", port);

                ThreadPool.QueueUserWorkItem(delegate { ListenLoop(); });

                // 4. Bereite Benutzerdatenordner für Browser vor und unterdrücke First-Run-Neustarts
                string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
                string userDataDir = Path.Combine(localAppData, "MiraNovel-Portable", "UserData");
                if (!Directory.Exists(userDataDir)) Directory.CreateDirectory(userDataDir);

                string firstRunSentinel = Path.Combine(userDataDir, "First Run");
                if (!File.Exists(firstRunSentinel))
                {
                    try { File.WriteAllText(firstRunSentinel, ""); } catch { }
                }

                string browser = FindBrowser();

                // 5. Starte Browser im Hintergrund während der Splashscreen läuft
                if (!string.IsNullOrEmpty(browser))
                {
                    ProcessStartInfo psi = new ProcessStartInfo();
                    psi.FileName = browser;
                    psi.Arguments = string.Format(
                        "--app=\"{0}\" --user-data-dir=\"{1}\" --no-first-run --no-default-browser-check --disable-features=msStartupBoost,Translate --window-size=1280,820",
                        prefix, userDataDir
                    );
                    psi.UseShellExecute = false;
                    try { Process.Start(psi); } catch { }
                }
                else
                {
                    try { Process.Start(new ProcessStartInfo(prefix) { UseShellExecute = true }); } catch { }
                }

                // 6. Garantiere exakt 5 Sekunden Anzeige des Splashscreens
                long elapsed = startupWatch.ElapsedMilliseconds;
                if (elapsed < 5000)
                {
                    Thread.Sleep((int)(5000 - elapsed));
                }

                // 7. Splashscreen nach 5 Sekunden schließen
                if (splash != null && splash.IsHandleCreated)
                {
                    try
                    {
                        splash.Invoke((MethodInvoker)delegate { splash.Close(); });
                    }
                    catch { }
                }

                // 8. Server am Leben halten, solange das Fenster aktiv ist
                DateTime startTime = DateTime.UtcNow;
                _lastHeartbeat = DateTime.UtcNow;

                while (_isRunning)
                {
                    Thread.Sleep(500);

                    // Während der ersten 90 Sekunden bleibt der Server in jedem Fall aktiv
                    if ((DateTime.UtcNow - startTime).TotalSeconds < 90)
                    {
                        continue;
                    }

                    // Falls nach 90 Sekunden seit mehr als 20 Sekunden kein Lebenszeichen empfangen wurde:
                    if ((DateTime.UtcNow - _lastHeartbeat).TotalSeconds > 20)
                    {
                        break;
                    }
                }
            }
            catch (Exception ex)
            {
                if (splash != null && splash.IsHandleCreated)
                {
                    try { splash.Invoke((MethodInvoker)delegate { splash.Close(); }); } catch { }
                }

                MessageBox.Show(
                    "Fehler beim Starten von MiraNovel Portable:\n\n" + ex.Message,
                    "MiraNovel Portable", MessageBoxButtons.OK, MessageBoxIcon.Error
                );
            }
            finally
            {
                Cleanup();
            }
        }

        private static int StartListener(HttpListener listener)
        {
            Random rnd = new Random();
            for (int attempt = 0; attempt < 30; attempt++)
            {
                int port = rnd.Next(18420, 18990);
                try
                {
                    listener.Prefixes.Clear();
                    string prefix = string.Format("http://127.0.0.1:{0}/", port);
                    listener.Prefixes.Add(prefix);
                    listener.Start();
                    return port;
                }
                catch
                {
                    try { listener.Stop(); } catch { }
                }
            }
            throw new InvalidOperationException("Konnte keinen freien Port für den lokalen Webserver starten.");
        }

        private static void ListenLoop()
        {
            while (_isRunning && _listener != null && _listener.IsListening)
            {
                try
                {
                    HttpListenerContext context = _listener.GetContext();
                    ThreadPool.QueueUserWorkItem(delegate { ProcessRequest(context); });
                }
                catch
                {
                    if (!_isRunning) break;
                    Thread.Sleep(50);
                }
            }
        }

        private static void ProcessRequest(HttpListenerContext context)
        {
            try
            {
                HttpListenerRequest req = context.Request;
                HttpListenerResponse res = context.Response;

                string rawPath = req.Url.AbsolutePath.TrimStart('/');

                // Heartbeat / Keepalive von der Benutzeroberfläche
                if (rawPath.Equals("api/heartbeat", StringComparison.OrdinalIgnoreCase))
                {
                    _lastHeartbeat = DateTime.UtcNow;
                    res.ContentType = "application/json; charset=utf-8";
                    byte[] b = System.Text.Encoding.UTF8.GetBytes("{\"ok\":true}");
                    res.ContentLength64 = b.Length;
                    res.OutputStream.Write(b, 0, b.Length);
                    res.OutputStream.Flush();
                    res.Close();
                    return;
                }

                // Sauberes Schließen beim Verlassen der Seite
                if (rawPath.Equals("api/exit", StringComparison.OrdinalIgnoreCase))
                {
                    _isRunning = false;
                    res.StatusCode = 200;
                    res.Close();
                    return;
                }

                // Nativer Dateiordner-Auswahldialog
                if (rawPath.Equals("api/pick-folder", StringComparison.OrdinalIgnoreCase))
                {
                    string title = req.QueryString["title"] ?? "Speicherort auswählen";
                    string selected = null;
                    Thread staThread = new Thread(delegate()
                    {
                        selected = NativeFolderDialog.SelectFolder(title);
                    });
                    staThread.SetApartmentState(ApartmentState.STA);
                    staThread.Start();
                    staThread.Join();

                    res.ContentType = "application/json; charset=utf-8";
                    string json = selected != null
                        ? string.Format("{{\"path\":\"{0}\"}}", selected.Replace("\\", "/"))
                        : "{\"canceled\":true}";
                    byte[] b = System.Text.Encoding.UTF8.GetBytes(json);
                    res.ContentLength64 = b.Length;
                    res.OutputStream.Write(b, 0, b.Length);
                    res.OutputStream.Flush();
                    res.Close();
                    return;
                }

                // Ausliefern statischer Web-Dateien
                if (string.IsNullOrEmpty(rawPath)) rawPath = "index.html";
                string filePath = Path.Combine(_tempDistDir, rawPath.Replace('/', Path.DirectorySeparatorChar));
                if (!File.Exists(filePath)) filePath = Path.Combine(_tempDistDir, "index.html");

                if (!File.Exists(filePath))
                {
                    res.StatusCode = 404;
                    res.Close();
                    return;
                }

                string ext = Path.GetExtension(filePath).ToLowerInvariant();
                res.ContentType = MimeTypes.Get(ext);

                byte[] buffer = File.ReadAllBytes(filePath);
                res.ContentLength64 = buffer.Length;
                res.OutputStream.Write(buffer, 0, buffer.Length);
                res.OutputStream.Flush();
                res.Close();
            }
            catch
            {
                try { context.Response.Close(); } catch { }
            }
        }

        private static string FindBrowser()
        {
            string[] candidates = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Google", "Chrome", "Application", "chrome.exe")
            };

            foreach (string p in candidates)
            {
                if (File.Exists(p)) return p;
            }
            return null;
        }

        private static Image LoadSplashImage()
        {
            try
            {
                Assembly asm = Assembly.GetExecutingAssembly();
                Stream s = asm.GetManifestResourceStream("SplashScreen.png");
                if (s != null)
                {
                    return Image.FromStream(s);
                }

                string localFile = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "SplashScreen.png");
                if (File.Exists(localFile)) return Image.FromFile(localFile);

                string iconFile = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, @"src-tauri\icons\SplashScreen.png");
                if (File.Exists(iconFile)) return Image.FromFile(iconFile);
            }
            catch { }
            return null;
        }

        private static void Cleanup()
        {
            _isRunning = false;
            try
            {
                if (_listener != null && _listener.IsListening)
                {
                    _listener.Stop();
                    _listener.Close();
                }
            }
            catch { }

            try
            {
                if (!string.IsNullOrEmpty(_tempDistDir) && Directory.Exists(_tempDistDir))
                {
                    Directory.Delete(_tempDistDir, true);
                }
            }
            catch { }
        }
    }
}
