// Controla Cloudflare WARP con su propio programa de comandos (warp-cli) y lo instala si falta.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace PingSur
{
    public enum EstadoWarp { SinInstalar, SinConfigurar, Apagado, Conectando, Encendido, ConError }

    public static class Warp
    {
        const string Descarga = "https://downloads.cloudflareclient.com/v1/download/windows/ga";
        static readonly string Carpeta = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Cloudflare\Cloudflare WARP");
        static string Cli { get { return Path.Combine(Carpeta, "warp-cli.exe"); } }

        static string Ejecutar(string args)
        {
            var info = new ProcessStartInfo(Cli, args)
            {
                UseShellExecute = false, CreateNoWindow = true,
                RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true,
                StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8
            };
            using (var p = Process.Start(info))
            {
                p.StandardInput.Close();
                var salida = p.StandardOutput.ReadToEndAsync();
                var error = p.StandardError.ReadToEndAsync();
                if (!p.WaitForExit(15000)) { p.Kill(); throw new TimeoutException("WARP no respondió."); }
                return salida.Result + error.Result;
            }
        }

        public static EstadoWarp Interpretar(string texto)
        {
            // Primero el estado: el motivo puede traer toda la configuración de WARP.
            try
            {
                var d = (Dictionary<string, object>)new JavaScriptSerializer().DeserializeObject(texto);
                switch (d["status"] as string)
                {
                    case "Connected": return EstadoWarp.Encendido;
                    case "Connecting": return EstadoWarp.Conectando;
                    case "Disconnected": return EstadoWarp.Apagado;
                }
            }
            catch (ArgumentException) { }
            catch (KeyNotFoundException) { }
            catch (InvalidCastException) { }
            // Sin términos aceptados o sin registro, el usuario debe terminar la configuración en la app de WARP.
            if (texto.IndexOf("Terms of Service", StringComparison.OrdinalIgnoreCase) >= 0 ||
                texto.IndexOf("Registration", StringComparison.OrdinalIgnoreCase) >= 0) return EstadoWarp.SinConfigurar;
            return EstadoWarp.ConError;
        }

        public static EstadoWarp Estado()
        {
            if (!File.Exists(Cli)) return EstadoWarp.SinInstalar;
            try { return Interpretar(Ejecutar("-j status")); }
            catch (TimeoutException) { return EstadoWarp.ConError; }
        }

        static async Task Cambiar(string orden, EstadoWarp esperado, string fallo)
        {
            await Task.Run(() => Ejecutar(orden));
            for (int i = 0; i < 30; i++)
            {
                if (await Task.Run(() => Estado()) == esperado)
                {
                    await Task.Delay(2000); // la red tarda un momento en asentarse
                    return;
                }
                await Task.Delay(1000);
            }
            throw new InvalidOperationException(fallo);
        }

        public static Task Encender() { return Cambiar("connect", EstadoWarp.Encendido, "WARP no logró conectarse."); }
        public static Task Apagar() { return Cambiar("disconnect", EstadoWarp.Apagado, "WARP no se apagó. Hazlo desde su ícono de nube."); }

        // true si el tráfico pasa por WARP; null si no se pudo comprobar.
        public static bool? Desvia()
        {
            try
            {
                ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                var r = (HttpWebRequest)WebRequest.Create("https://www.cloudflare.com/cdn-cgi/trace");
                r.KeepAlive = false;
                r.Timeout = 8000;
                using (var resp = r.GetResponse())
                using (var s = new StreamReader(resp.GetResponseStream()))
                {
                    var t = s.ReadToEnd();
                    return t.Contains("warp=on") || t.Contains("warp=plus");
                }
            }
            catch (WebException) { return null; }
        }

        public static void AbrirApp()
        {
            Process.Start(new ProcessStartInfo(Path.Combine(Carpeta, "Cloudflare WARP.exe")) { UseShellExecute = true });
        }

        public static bool FirmaDeCloudflare(string archivo)
        {
            var info = new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, @"WindowsPowerShell\v1.0\powershell.exe"),
                "-NoProfile -NonInteractive -Command \"$f = Get-AuthenticodeSignature -LiteralPath $env:PINGSUR_ARCHIVO; " +
                "if ($f.Status -eq 'Valid' -and $f.SignerCertificate.Subject -match 'O=.Cloudflare, Inc\\.') { exit 0 } else { exit 1 }\"")
            { UseShellExecute = false, CreateNoWindow = true };
            info.EnvironmentVariables["PINGSUR_ARCHIVO"] = archivo;
            // Con un PSModulePath heredado de otra versión de PowerShell, el comando podría no cargar.
            info.EnvironmentVariables.Remove("PSModulePath");
            using (var p = Process.Start(info)) { p.WaitForExit(); return p.ExitCode == 0; }
        }

        public static async Task Bajar(string destino, Action<int> avance)
        {
            ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
            using (var w = new WebClient())
            {
                w.DownloadProgressChanged += (s, e) => avance(e.ProgressPercentage);
                await w.DownloadFileTaskAsync(new Uri(Descarga), destino);
            }
        }

        // Descarga el instalador oficial, comprueba su firma y lo abre. Devuelve false si el usuario cancela.
        public static async Task<bool> Instalar(Action<string> aviso)
        {
            var dir = Path.Combine(Path.GetTempPath(), "PingSur-" + Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(dir);
            var msi = Path.Combine(dir, "Cloudflare_WARP.msi");
            try
            {
                aviso("Descargando Cloudflare WARP...");
                await Bajar(msi, p => aviso("Descargando Cloudflare WARP... " + p + " %"));
                // El archivo queda bloqueado contra cambios desde la comprobación hasta que termina de instalarse.
                using (new FileStream(msi, FileMode.Open, FileAccess.Read, FileShare.Read))
                {
                    aviso("Comprobando que el instalador sea de Cloudflare...");
                    if (!await Task.Run(() => FirmaDeCloudflare(msi)))
                        throw new InvalidOperationException("El instalador no tiene la firma de Cloudflare, así que no lo abrí.");
                    aviso("Sigue los pasos del instalador y acepta el permiso de Windows.");
                    var inst = Process.Start(new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, "msiexec.exe"),
                        "/i \"" + msi + "\"") { UseShellExecute = false });
                    await Task.Run(() => inst.WaitForExit());
                    if (inst.ExitCode == 1602) return false;
                    if (inst.ExitCode != 0 && inst.ExitCode != 3010)
                        throw new InvalidOperationException("La instalación falló (código " + inst.ExitCode + ").");
                    return true;
                }
            }
            finally
            {
                try { Directory.Delete(dir, true); } catch (IOException) { } catch (UnauthorizedAccessException) { }
            }
        }
    }

    public class FilaRuta
    {
        public string Codigo;
        public double? Antes, Despues;
        public string Nombre { get; set; }
        public string Directo { get { return Texto(Antes); } }
        public string ConWarp { get { return Texto(Despues); } }
        public string Cambio
        {
            get
            {
                if (!Antes.HasValue || !Despues.HasValue) return "—";
                double d = Math.Round(Antes.Value - Despues.Value);
                return d >= 1 ? d + " ms menos" : d <= -1 ? -d + " ms más" : "Igual";
            }
        }
        static string Texto(double? x) { return x.HasValue ? x.Value.ToString("0") + " ms" : "Sin respuesta"; }
    }

    public static class RutaRapida
    {
        // Vale la pena si Argentina o Brasil bajan 5 ms o más y ninguno de los dos empeora otro tanto.
        public static bool Conviene(IEnumerable<FilaRuta> filas)
        {
            bool mejora = false;
            foreach (var f in filas.Where(x => x.Codigo == "eze" || x.Codigo == "gru"))
            {
                if (f.Antes.HasValue && !f.Despues.HasValue) return false;
                if (!f.Despues.HasValue) continue;
                if (!f.Antes.HasValue) { mejora = true; continue; }
                double d = f.Antes.Value - f.Despues.Value;
                if (d <= -5) return false;
                if (d >= 5) mejora = true;
            }
            return mejora;
        }

        static async Task<double?[]> Medir(List<Region> r)
        {
            return (await Task.WhenAll(r.Select(x => PruebaTunel.Mejor(x.Ips)))).Select(m => m.Ms).ToArray();
        }

        // Mide sin WARP y con WARP. Lo deja encendido solo si conviene; si algo falla, lo deja apagado.
        public static async Task<Tuple<List<FilaRuta>, bool>> Comparar(List<Region> regiones, Action<string> aviso)
        {
            var r = Valve.Sudamerica.Select(c => regiones.FirstOrDefault(x => x.Codigo == c)).Where(x => x != null).ToList();
            Exception error;
            try
            {
                if (await Task.Run(() => Warp.Estado()) != EstadoWarp.Apagado) await Warp.Apagar();
                aviso("Midiendo tu ruta normal...");
                var antes = await Medir(r);
                aviso("Encendiendo WARP...");
                await Warp.Encender();
                if (await Task.Run(() => Warp.Desvia()) == false)
                    throw new InvalidOperationException("WARP está conectado, pero no desvía el tráfico. En su configuración, elige el modo \"Tráfico y DNS\".");
                aviso("Midiendo con WARP...");
                var despues = await Medir(r);
                var filas = r.Select((x, i) => new FilaRuta { Codigo = x.Codigo, Nombre = x.Nombre, Antes = antes[i], Despues = despues[i] }).ToList();
                bool conviene = Conviene(filas);
                if (!conviene) await Warp.Apagar();
                return Tuple.Create(filas, conviene);
            }
            catch (Exception x) { error = x; }
            try { await Warp.Apagar(); } catch (InvalidOperationException) { } catch (TimeoutException) { }
            throw new InvalidOperationException(error.Message, error);
        }
    }
}
