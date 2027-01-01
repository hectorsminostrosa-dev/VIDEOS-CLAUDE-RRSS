// Ping Sur: mide el ping a los servidores de CS2, permite elegir la región y comparar DNS.
// Se compila con el csc.exe que trae Windows (C# 5): ver compilar.ps1.
using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.Versioning;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Markup;
using System.Windows.Media;
using System.Windows.Threading;
using Microsoft.Win32;

[assembly: AssemblyTitle("Ping Sur")]
[assembly: AssemblyProduct("Ping Sur")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: TargetFramework(".NETFramework,Version=v4.8", FrameworkDisplayName = ".NET Framework 4.8")]

namespace PingSur
{
    public class Region
    {
        public string Codigo;
        public string Nombre;
        public double Lon, Lat;
        public List<string> Ips = new List<string>();
    }

    public static class Valve
    {
        const string Url = "https://api.steampowered.com/ISteamApps/GetSDRConfig/v1/?appid=730";
        public static readonly string[] Sudamerica = { "scl", "eze", "gru", "lim" };

        public static List<Region> Descargar()
        {
            ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
            using (var w = new WebClient())
            {
                w.Encoding = Encoding.UTF8;
                return Leer(w.DownloadString(Url));
            }
        }

        public static List<Region> Leer(string json)
        {
            var s = new JavaScriptSerializer { MaxJsonLength = 50000000 };
            var raiz = (Dictionary<string, object>)s.DeserializeObject(json);
            var pops = (Dictionary<string, object>)raiz["pops"];
            var lista = new List<Region>();
            foreach (var p in pops)
            {
                var d = (Dictionary<string, object>)p.Value;
                object relays, desc, geo;
                if (!d.TryGetValue("relays", out relays)) continue;
                var r = new Region { Codigo = p.Key };
                r.Nombre = d.TryGetValue("desc", out desc) ? Traducir((string)desc) : p.Key;
                if (d.TryGetValue("geo", out geo) && ((object[])geo).Length == 2)
                {
                    r.Lon = Convert.ToDouble(((object[])geo)[0]);
                    r.Lat = Convert.ToDouble(((object[])geo)[1]);
                }
                foreach (Dictionary<string, object> x in (object[])relays)
                {
                    IPAddress ip;
                    if (x.ContainsKey("ipv4") && IPAddress.TryParse((string)x["ipv4"], out ip)) r.Ips.Add(ip.ToString());
                }
                if (r.Ips.Count > 0) lista.Add(r);
            }
            if (lista.Count == 0) throw new InvalidDataException("La lista de servidores llegó vacía.");
            return lista;
        }

        static string Traducir(string t)
        {
            return t.Replace("Brazil", "Brasil").Replace("Sao Paulo", "São Paulo").Replace("Peru", "Perú");
        }

        // Ida y vuelta por fibra en línea recta desde Santiago (la luz recorre unos 200 km por ms).
        public static double MinimoFisico(Region r)
        {
            const double lat0 = -33.45, lon0 = -70.67, g = Math.PI / 180;
            double a = Math.Pow(Math.Sin((r.Lat - lat0) * g / 2), 2) +
                       Math.Cos(lat0 * g) * Math.Cos(r.Lat * g) * Math.Pow(Math.Sin((r.Lon - lon0) * g / 2), 2);
            return 2 * 6371 * Math.Asin(Math.Min(1, Math.Sqrt(a))) * 2 / 200;
        }
    }

    // Una sola regla de salida del firewall, solo UDP y solo hacia direcciones publicadas por Valve.
    public static class Firewall
    {
        public const string NombreRegla = "Ping Sur - regiones CS2 bloqueadas";

        static dynamic Politica()
        {
            return Activator.CreateInstance(Type.GetTypeFromProgID("HNetCfg.FwPolicy2"));
        }

        public static dynamic CrearRegla(List<Region> bloqueadas)
        {
            dynamic r = Activator.CreateInstance(Type.GetTypeFromProgID("HNetCfg.FWRule"));
            r.Name = NombreRegla;
            r.Description = string.Join(",", bloqueadas.Select(x => x.Codigo));
            r.Protocol = 17;
            r.Direction = 2;
            r.Action = 0;
            r.Profiles = 0x7FFFFFFF;
            r.RemoteAddresses = string.Join(",", bloqueadas.SelectMany(x => x.Ips).Distinct());
            r.Enabled = true;
            return r;
        }

        static dynamic Buscar(dynamic politica)
        {
            try { return politica.Rules.Item(NombreRegla); }
            catch (FileNotFoundException) { return null; }
        }

        public static void Aplicar(List<Region> bloqueadas)
        {
            dynamic nueva = CrearRegla(bloqueadas);
            Quitar();
            Politica().Rules.Add(nueva);
        }

        public static void Quitar()
        {
            dynamic p = Politica();
            for (int i = 0; i < 20 && Buscar(p) != null; i++) p.Rules.Remove(NombreRegla);
        }

        // null si no hay bloqueo. Devuelve los códigos y las IP de la regla activa.
        public static Tuple<HashSet<string>, HashSet<string>> Leer()
        {
            dynamic r = Buscar(Politica());
            if (r == null) return null;
            string cod = r.Description, ips = r.RemoteAddresses;
            return Tuple.Create(new HashSet<string>(cod.Split(',')),
                                new HashSet<string>(ips.Split(',').Select(x => x.Split('/')[0])));
        }
    }

    public static class Dns
    {
        const string Respaldo = @"SOFTWARE\PingSur\DnsAnterior";
        const string Interfaces = @"SYSTEM\CurrentControlSet\Services\Tcpip\Parameters\Interfaces\";

        public static NetworkInterface Adaptador()
        {
            return NetworkInterface.GetAllNetworkInterfaces().FirstOrDefault(n =>
                n.OperationalStatus == OperationalStatus.Up &&
                n.NetworkInterfaceType != NetworkInterfaceType.Loopback &&
                n.NetworkInterfaceType != NetworkInterfaceType.Tunnel &&
                Puerta(n) != null);
        }

        public static IPAddress Puerta(NetworkInterface n)
        {
            return n.GetIPProperties().GatewayAddresses.Select(g => g.Address).FirstOrDefault(a =>
                a.AddressFamily == AddressFamily.InterNetwork && !a.Equals(IPAddress.Any));
        }

        public static List<string> Actuales(NetworkInterface n)
        {
            return n.GetIPProperties().DnsAddresses
                .Where(a => a.AddressFamily == AddressFamily.InterNetwork).Select(a => a.ToString()).ToList();
        }

        static byte[] Pregunta(ushort id, string nombre)
        {
            var b = new List<byte> { (byte)(id >> 8), (byte)id, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0 };
            foreach (var parte in nombre.Split('.'))
            {
                b.Add((byte)parte.Length);
                b.AddRange(Encoding.ASCII.GetBytes(parte));
            }
            b.AddRange(new byte[] { 0, 0, 1, 0, 1 });
            return b.ToArray();
        }

        // Tiempo de respuesta en ms, o null si no contestó bien.
        static double? Consultar(string servidor, string nombre, ushort id)
        {
            try
            {
                using (var u = new UdpClient())
                {
                    u.Client.ReceiveTimeout = 1500;
                    u.Connect(IPAddress.Parse(servidor), 53);
                    var q = Pregunta(id, nombre);
                    var reloj = Stopwatch.StartNew();
                    u.Send(q, q.Length);
                    IPEndPoint de = null;
                    var r = u.Receive(ref de);
                    if (r.Length < 12 || r[0] != q[0] || r[1] != q[1] || (r[3] & 15) != 0) return null;
                    return reloj.Elapsed.TotalMilliseconds;
                }
            }
            catch (SocketException) { return null; }
        }

        public static double? Medir(string servidor)
        {
            string[] nombres = { "steampowered.com", "google.com", "faceit.com", "youtube.com", "wikipedia.org" };
            var t = new List<double>();
            var azar = new Random();
            for (int v = 0; v < 2; v++)
                foreach (var n in nombres)
                {
                    var x = Consultar(servidor, n, (ushort)azar.Next(1, 65535));
                    if (x.HasValue) t.Add(x.Value);
                    else if (t.Count == 0) return null;
                }
            if (t.Count < 6) return null;
            t.Sort();
            return t[t.Count / 2];
        }

        static void Netsh(string args)
        {
            var p = Process.Start(new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, "netsh.exe"), args)
            { UseShellExecute = false, CreateNoWindow = true });
            p.WaitForExit();
            if (p.ExitCode != 0) throw new InvalidOperationException("netsh falló: " + args);
        }

        static void Fijar(NetworkInterface n, List<string> ips)
        {
            int i = n.GetIPProperties().GetIPv4Properties().Index;
            if (ips.Count == 0) Netsh("interface ipv4 set dnsservers name=" + i + " source=dhcp");
            else
            {
                Netsh("interface ipv4 set dnsservers name=" + i + " source=static address=" + ips[0] + " validate=no");
                for (int k = 1; k < ips.Count; k++)
                    Netsh("interface ipv4 add dnsservers name=" + i + " address=" + ips[k] + " index=" + (k + 1) + " validate=no");
            }
            DnsFlush();
        }

        [System.Runtime.InteropServices.DllImport("dnsapi.dll", EntryPoint = "DnsFlushResolverCache")]
        static extern bool DnsFlush();

        static List<string> Separar(string t)
        {
            return (t ?? "").Split(new[] { ',', ' ' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(x => IPAddress.Parse(x).ToString()).ToList();
        }

        public static void Aplicar(string lista)
        {
            var ips = Separar(lista);
            var n = Adaptador();
            if (n == null || ips.Count == 0) throw new InvalidOperationException("No hay una conexión activa.");
            using (var actual = Registry.LocalMachine.OpenSubKey(Interfaces + n.Id))
            using (var resp = Registry.LocalMachine.CreateSubKey(Respaldo))
                // Solo se guarda la primera vez, para no pisar el DNS original.
                if (resp.GetValue(n.Id) == null)
                    resp.SetValue(n.Id, (actual == null ? null : actual.GetValue("NameServer") as string) ?? "");
            Fijar(n, ips);
        }

        public static bool HayRespaldo()
        {
            using (var k = Registry.LocalMachine.OpenSubKey(Respaldo)) return k != null && k.ValueCount > 0;
        }

        public static void Restaurar()
        {
            using (var k = Registry.LocalMachine.OpenSubKey(Respaldo, true))
            {
                if (k == null) return;
                foreach (var n in NetworkInterface.GetAllNetworkInterfaces())
                {
                    var previo = k.GetValue(n.Id) as string;
                    if (previo == null) continue;
                    Fijar(n, Separar(previo));
                    k.DeleteValue(n.Id);
                }
                if (k.ValueCount > 0) return;
            }
            Registry.LocalMachine.DeleteSubKeyTree(@"SOFTWARE\PingSur", false);
        }
    }

    public class Aviso : INotifyPropertyChanged
    {
        public event PropertyChangedEventHandler PropertyChanged;
        protected void Cambio(string n)
        {
            var h = PropertyChanged;
            if (h != null) h(this, new PropertyChangedEventArgs(n));
        }
    }

    public class Fila : Aviso
    {
        public Region Region;             // null si no es de Valve
        public List<string> Candidatas = new List<string>();
        public string Ip;
        public readonly List<long> Muestras = new List<long>(); // -1 = perdido
        bool elegido;

        static Brush Tinta(byte r, byte g, byte b) { var x = new SolidColorBrush(System.Windows.Media.Color.FromRgb(r, g, b)); x.Freeze(); return x; }
        static readonly Brush Verde = Tinta(0x6F, 0xD8, 0x9A), Ambar = Tinta(0xF2, 0xB8, 0x4B), Rojo = Tinta(0xF0, 0x71, 0x6B), Gris = Tinta(0x97, 0xA5, 0xB4);

        public Fila() { Ping = Variacion = Perdida = "—"; Minimo = ""; Color = Gris; Grafico = new PointCollection(); }

        public string Nombre { get; set; }
        public bool Elegido { get { return elegido; } set { elegido = value; Cambio("Elegido"); } }
        public Visibility VerCasilla { get { return Region != null ? Visibility.Visible : Visibility.Collapsed; } }
        public Visibility VerTexto { get { return Region == null ? Visibility.Visible : Visibility.Collapsed; } }
        public string Ping { get; private set; }
        public string Variacion { get; private set; }
        public string Perdida { get; private set; }
        public string Minimo { get; set; }
        public Brush Color { get; private set; }
        public PointCollection Grafico { get; private set; }

        public double PromedioMs, VariacionMs, PerdidaPct;
        public bool Responde;

        static async Task<long> Uno(string ip)
        {
            try
            {
                using (var p = new Ping())
                {
                    var r = await p.SendPingAsync(ip, 1000);
                    return r.Status == IPStatus.Success ? r.RoundtripTime : -1;
                }
            }
            catch (PingException) { return -1; }
        }

        async Task ElegirMejor()
        {
            var pruebas = Candidatas.Select(async ip =>
            {
                long mejor = long.MaxValue;
                for (int i = 0; i < 3; i++)
                {
                    long t = await Uno(ip);
                    if (t >= 0) mejor = Math.Min(mejor, t);
                }
                return Tuple.Create(ip, mejor);
            }).ToArray();
            Ip = (await Task.WhenAll(pruebas)).OrderBy(x => x.Item2).First().Item1;
        }

        public async Task Medir()
        {
            if (Ip == null) await ElegirMejor();
            Muestras.Add(await Uno(Ip));
            if (Muestras.Count > 60) Muestras.RemoveAt(0);
            Calcular();
        }

        void Calcular()
        {
            var ok = Muestras.Where(x => x >= 0).ToList();
            PerdidaPct = 100.0 * (Muestras.Count - ok.Count) / Muestras.Count;
            Responde = ok.Count > 0;
            Perdida = Responde ? PerdidaPct.ToString("0") + " %" : "—";
            if (!Responde) { Ping = "Sin respuesta"; Color = Gris; }
            else
            {
                PromedioMs = ok.Skip(Math.Max(0, ok.Count - 10)).Average();
                VariacionMs = ok.Count < 2 ? 0 : ok.Zip(ok.Skip(1), (a, b) => (double)Math.Abs(a - b)).Average();
                Ping = PromedioMs < 1 ? "<1 ms" : PromedioMs.ToString("0") + " ms";
                Variacion = VariacionMs.ToString("0.0") + " ms";
                Color = PromedioMs <= 60 ? Verde : PromedioMs <= 110 ? Ambar : Rojo;
            }
            var pts = new PointCollection();
            double max = Math.Max(10, ok.Count > 0 ? ok.Max() * 1.15 : 10);
            for (int i = 0; i < Muestras.Count; i++)
                pts.Add(new Point(i * 3, Muestras[i] < 0 ? 1 : 25 - 23.0 * Muestras[i] / max));
            pts.Freeze();
            Grafico = pts;
            foreach (var n in new[] { "Ping", "Variacion", "Perdida", "Color", "Grafico" }) Cambio(n);
        }
    }

    public class FilaDns : Aviso
    {
        string tiempo = "—";
        bool elegido;
        public string Nombre { get; set; }
        public string Direcciones { get; set; }
        public string Nota { get; set; }
        public bool Elegido { get { return elegido; } set { elegido = value; Cambio("Elegido"); } }
        public string Tiempo { get { return tiempo; } set { tiempo = value; Cambio("Tiempo"); } }
    }

    public class FilaTunel
    {
        public string Nombre { get; set; }
        public string Directo { get; set; }
        public string Tunel { get; set; }
        public string Veredicto { get; set; }
        public double Ahorro;
        public bool Medido;
    }

    // Estima si un intermediario acortaría la ruta. No crea ningún túnel.
    public static class PruebaTunel
    {
        static readonly string[] Santiago = { "scl-cl-ping.vultr.com", "objectstorage.sa-santiago-1.oraclecloud.com" };
        static readonly string[] SaoPaulo = { "sao-br-ping.vultr.com", "objectstorage.sa-saopaulo-1.oraclecloud.com", "s3.sa-east-1.amazonaws.com" };

        // Ping de Santiago a cada región de Valve, medido desde una conexión en Santiago el 2026-12-26.
        static readonly Dictionary<string, double> DesdeSantiago = new Dictionary<string, double> { { "eze", 21 }, { "gru", 48 }, { "lim", 32 } };
        const double DentroDeLaCiudad = 1;

        public class Medida { public double? Ms; public double Perdida; }

        static async Task<Medida> Pings(string ip, int veces)
        {
            var ok = new List<long>();
            for (int i = 0; i < veces; i++)
            {
                try
                {
                    using (var p = new Ping())
                    {
                        var r = await p.SendPingAsync(ip, 1000);
                        if (r.Status == IPStatus.Success) ok.Add(r.RoundtripTime);
                    }
                }
                catch (PingException) { }
                if (i == 3 && ok.Count == 0) break;
                await Task.Delay(100);
            }
            ok.Sort();
            return new Medida { Ms = ok.Count == 0 ? (double?)null : ok[ok.Count / 2], Perdida = 100.0 * (veces - ok.Count) / veces };
        }

        public static async Task<Medida> Mejor(IEnumerable<string> ips)
        {
            var m = await Task.WhenAll(ips.Select(ip => Pings(ip, 20)));
            return m.OrderBy(x => x.Ms ?? double.MaxValue).First();
        }

        static async Task<double?> CentroDeDatos(string[] nombres)
        {
            var ips = new List<string>();
            foreach (var n in nombres)
                try
                {
                    var ip = (await System.Net.Dns.GetHostAddressesAsync(n)).FirstOrDefault(a => a.AddressFamily == AddressFamily.InterNetwork);
                    if (ip != null) ips.Add(ip.ToString());
                }
                catch (SocketException) { }
            return ips.Count == 0 ? null : (await Mejor(ips)).Ms;
        }

        public static FilaTunel Evaluar(string codigo, string nombre, double? directo, double perdida, double? santiago, double? saoPaulo)
        {
            var f = new FilaTunel { Nombre = nombre, Directo = "Sin respuesta", Tunel = "—", Veredicto = "No se pudo medir" };
            if (!directo.HasValue) return f;
            f.Directo = directo.Value.ToString("0") + " ms";
            double? mejor = null;
            string via = "";
            if (santiago.HasValue && DesdeSantiago.ContainsKey(codigo)) { mejor = santiago.Value + DesdeSantiago[codigo]; via = "Santiago"; }
            if (saoPaulo.HasValue && codigo == "gru" && (!mejor.HasValue || saoPaulo.Value + DentroDeLaCiudad < mejor))
            { mejor = saoPaulo.Value + DentroDeLaCiudad; via = "São Paulo"; }
            if (!mejor.HasValue) return f;
            f.Medido = true;
            f.Tunel = "~" + mejor.Value.ToString("0") + " ms, por " + via;
            f.Ahorro = directo.Value - mejor.Value;
            string baja = f.Ahorro.ToString("0") + " ms menos";
            f.Veredicto = f.Ahorro >= 15 ? "Probablemente sí: unos " + baja
                        : f.Ahorro >= 5 ? "Quizás: unos " + baja
                        : "No: tu ruta ya es buena";
            if (perdida >= 5) f.Veredicto += ". Ojo: pierdes " + perdida.ToString("0") + " % de los datos";
            return f;
        }

        public static async Task<List<FilaTunel>> Hacer(List<Region> regiones)
        {
            var scl = CentroDeDatos(Santiago);
            var sao = CentroDeDatos(SaoPaulo);
            var destinos = new[] { "eze", "gru", "lim" }.Select(c => regiones.FirstOrDefault(r => r.Codigo == c)).Where(r => r != null).ToList();
            var directos = await Task.WhenAll(destinos.Select(r => Mejor(r.Ips)));
            double? a = await scl, b = await sao;
            return destinos.Select((r, i) => Evaluar(r.Codigo, r.Nombre, directos[i].Ms, directos[i].Perdida, a, b)).ToList();
        }

        public static string Concluir(List<FilaTunel> filas, bool routerMalo)
        {
            if (routerMalo) return "Primero arregla tu casa: la conexión con tu router es inestable y un túnel no corrige eso. Usa cable de red, pausa las descargas y repite la prueba.";
            var m = filas.Where(f => f.Medido).ToList();
            if (m.Count == 0) return "No se pudo hacer la prueba: los servidores no respondieron. Revisa tu conexión y repítela.";
            double max = m.Max(f => f.Ahorro);
            string hora = " Repite la prueba en la noche, porque la ruta puede empeorar a esa hora.";
            if (max >= 15) return "Tu ruta parece dar rodeos: un túnel podría ayudarte. Usa una prueba gratis, si la ofrecen, y compara el ping antes de pagar. En FACEIT, consulta antes a su soporte.";
            if (max >= 5) return "Un túnel podría ayudarte un poco, pero la diferencia es chica y no está asegurada." + hora;
            return "No pagues por un túnel: tu ruta ya es casi tan buena como la mejor que pudimos estimar." + hora;
        }
    }

    public class App
    {
        Window v;
        TextBlock diagnostico, estado, dnsActual;
        CheckBox mundo;
        List<Region> regiones = new List<Region>();
        readonly List<Fila> filasValve = new List<Fila>();
        readonly List<Fila> filasPropias = new List<Fila>();
        Fila router;
        readonly ObservableCollection<Fila> visibles = new ObservableCollection<Fila>();
        readonly ObservableCollection<FilaDns> dns = new ObservableCollection<FilaDns>();
        bool midiendo;
        List<FilaTunel> tunel = new List<FilaTunel>();

        T Q<T>(string n) where T : class { return v.FindName(n) as T; }

        void Clic(string boton, Func<Task> accion)
        {
            var b = Q<Button>(boton);
            b.Click += async (s, e) =>
            {
                b.IsEnabled = false;
                try { await accion(); }
                catch (Exception x) { estado.Text = "Error: " + x.Message; }
                b.IsEnabled = true;
            };
        }

        static Task Hecho(Action a) { a(); return Task.FromResult(0); }

        public Window Crear()
        {
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("ventana.xaml"))
                v = (Window)XamlReader.Load(s);
            diagnostico = Q<TextBlock>("TxtDiagnostico");
            estado = Q<TextBlock>("TxtEstado");
            dnsActual = Q<TextBlock>("TxtDnsActual");
            mundo = Q<CheckBox>("ChkMundo");
            Q<ItemsControl>("ListaServidores").ItemsSource = visibles;
            Q<ItemsControl>("ListaDns").ItemsSource = dns;

            var red = Dns.Adaptador();
            if (red != null)
                router = new Fila { Nombre = "Tu router (dentro de tu casa)", Ip = Dns.Puerta(red).ToString() };

            Clic("BtnVerServidores", () => Hecho(() => Mostrar("Servidores")));
            Clic("BtnVerRuta", () => Hecho(() => Mostrar("Ruta")));
            Clic("BtnInstalarWarp", InstalarWarp);
            Clic("BtnAbrirWarp", () => Hecho(Warp.AbrirApp));
            Clic("BtnActivarRuta", ActivarRuta);
            Clic("BtnApagarRuta", ApagarRuta);
            var auto = Q<CheckBox>("ChkAuto");
            using (var k = Registry.CurrentUser.OpenSubKey(@"Software\PingSur"))
                auto.IsChecked = k != null && Equals(k.GetValue("Auto"), 1);
            auto.Click += (s, e) =>
            {
                using (var k = Registry.CurrentUser.CreateSubKey(@"Software\PingSur")) k.SetValue("Auto", auto.IsChecked == true ? 1 : 0);
            };
            Clic("BtnVerDns", () => { Mostrar("Dns"); return MedirDns(false); });
            Clic("BtnVerTunel", () => Hecho(() => Mostrar("Tunel")));
            Clic("BtnProbarTunel", ProbarTunel);
            Clic("BtnCopiarTunel", () => Hecho(CopiarTunel));
            Clic("BtnArg", () => Hecho(() => Marcar("eze")));
            Clic("BtnBra", () => Hecho(() => Marcar("gru")));
            Clic("BtnArgBra", () => Hecho(() => Marcar("eze", "gru")));
            Clic("BtnAplicar", AplicarBloqueo);
            Clic("BtnQuitar", QuitarBloqueo);
            Clic("BtnAgregar", AgregarServidor);
            Clic("BtnMedirDns", () => MedirDns(true));
            Clic("BtnAgregarDns", AgregarDns);
            Clic("BtnUsarDns", UsarDns);
            Clic("BtnRestaurarDns", RestaurarDns);
            mundo.Click += (s, e) => Ordenar();

            dns.Add(new FilaDns { Nombre = "Cloudflare", Direcciones = "1.1.1.1, 1.0.0.1", Nota = "Sin filtros" });
            dns.Add(new FilaDns { Nombre = "Google", Direcciones = "8.8.8.8, 8.8.4.4", Nota = "Sin filtros" });
            dns.Add(new FilaDns { Nombre = "Quad9", Direcciones = "9.9.9.9, 149.112.112.112", Nota = "Bloquea sitios maliciosos" });
            dns.Add(new FilaDns { Nombre = "OpenDNS", Direcciones = "208.67.222.222, 208.67.220.220", Nota = "Bloquea sitios de phishing" });
            dns.Add(new FilaDns { Nombre = "AdGuard", Direcciones = "94.140.14.14, 94.140.15.15", Nota = "Bloquea publicidad" });

            Mostrar("Ruta");
            Ordenar();
            Clic("BtnVerPasos", () => Hecho(() => Bienvenida().ShowDialog()));
            v.Loaded += async (s, e) => await Task.WhenAll(Cargar(), Vigilar());
            v.ContentRendered += (s, e) =>
            {
                using (var k = Registry.CurrentUser.CreateSubKey(@"Software\PingSur"))
                {
                    if (k.GetValue("Bienvenida") != null) return;
                    Bienvenida().ShowDialog();
                    k.SetValue("Bienvenida", 1);
                }
            };
            return v;
        }

        // Solo mira nombres de programas. "faceitservice" no cuenta: sigue activo aunque FACEIT esté cerrado.
        public static bool FaceitAbierto()
        {
            bool si = false;
            foreach (var p in Process.GetProcesses())
                using (p)
                    if (p.ProcessName.StartsWith("faceit", StringComparison.OrdinalIgnoreCase) &&
                        !p.ProcessName.Equals("faceitservice", StringComparison.OrdinalIgnoreCase)) si = true;
            return si;
        }

        public void MostrarAvisoFaceit(bool faceit, bool bloqueo, bool warp)
        {
            Q<Border>("AvisoFaceit").Visibility = faceit && (bloqueo || warp) ? Visibility.Visible : Visibility.Collapsed;
            var que = new List<string>();
            var como = new List<string>();
            if (warp) { que.Add("WARP encendido"); como.Add("\"Apagar WARP\" en Ruta rápida"); }
            if (bloqueo) { que.Add("un bloqueo de regiones activo"); como.Add("\"Quitar bloqueo\" en Servidores CS2"); }
            Q<TextBlock>("TxtFaceit").Text = "FACEIT está abierto y tienes " + string.Join(" y ", que) +
                ". Antes de jugar en FACEIT, pulsa " + string.Join(" y ", como) + ".";
        }

        bool ocupado, encendidoPorAuto;
        string resultado = "";

        static bool Cs2Abierto()
        {
            var p = Process.GetProcessesByName("cs2");
            foreach (var x in p) x.Dispose();
            return p.Length > 0;
        }

        async Task Vigilar()
        {
            // Si CS2 ya estaba abierto, no se toca la conexión: podría haber una partida en curso.
            bool cs2Antes = await Task.Run(() => Cs2Abierto());
            while (true)
            {
                try
                {
                    var e = await Task.Run(() => Warp.Estado());
                    var faceit = await Task.Run(() => FaceitAbierto());
                    var bloqueo = faceit && await Task.Run(() => Firewall.Leer() != null);
                    var cs2 = await Task.Run(() => Cs2Abierto());
                    if (!ocupado)
                    {
                        if (cs2 && !cs2Antes && e == EstadoWarp.Apagado && Q<CheckBox>("ChkAuto").IsChecked == true)
                        {
                            if (faceit) resultado = "No encendí WARP al abrir CS2 porque FACEIT está abierto.";
                            else
                            {
                                await Ocupar(() => Warp.Encender());
                                encendidoPorAuto = true;
                                resultado = "Encendí WARP al abrir CS2. Lo apagaré cuando lo cierres.";
                            }
                            e = await Task.Run(() => Warp.Estado());
                        }
                        else if (!cs2 && cs2Antes && encendidoPorAuto)
                        {
                            encendidoPorAuto = false;
                            if (e == EstadoWarp.Encendido) await Ocupar(() => Warp.Apagar());
                            resultado = "Apagué WARP al cerrarse CS2.";
                            e = await Task.Run(() => Warp.Estado());
                        }
                        cs2Antes = cs2;
                    }
                    MostrarAvisoFaceit(faceit, bloqueo, e == EstadoWarp.Encendido);
                    if (!ocupado) MostrarWarp(e);
                }
                catch (Exception x) { estado.Text = "Error al revisar WARP o FACEIT: " + x.Message; }
                await Task.Delay(3000);
            }
        }

        public void MostrarWarp(EstadoWarp e)
        {
            string titulo = "", texto = "";
            switch (e)
            {
                case EstadoWarp.SinInstalar:
                    titulo = "Falta Cloudflare WARP";
                    texto = "Es un programa gratis de Cloudflare que puede acortar el camino hacia los servidores de Argentina y Brasil. Ping Sur lo descarga de la página oficial (unos 70 MB) y comprueba su firma. Tú aceptas el permiso de Windows y los términos de Cloudflare.";
                    break;
                case EstadoWarp.SinConfigurar:
                    titulo = "Falta terminar de configurar WARP";
                    texto = "Abre WARP y acepta sus términos. Después vuelve aquí.";
                    break;
                case EstadoWarp.Apagado:
                    titulo = "WARP está apagado";
                    texto = "Pulsa \"Activar ruta rápida\": mide tu ping con y sin WARP, y lo deja encendido solo si mejora. Tu internet se corta unos segundos.";
                    break;
                case EstadoWarp.Conectando:
                    titulo = "WARP se está conectando...";
                    break;
                case EstadoWarp.Encendido:
                    titulo = "WARP está encendido";
                    texto = "Seguirá encendido aunque cierres Ping Sur. Pulsa \"Volver a comparar\" para saber si te conviene.";
                    break;
                default:
                    titulo = "WARP no responde";
                    texto = "Abre WARP para revisar qué pasa.";
                    break;
            }
            Q<TextBlock>("TxtWarpEstado").Text = titulo;
            Q<TextBlock>("TxtRuta").Text = resultado != "" ? resultado : texto;
            bool listo = e == EstadoWarp.Apagado || e == EstadoWarp.Encendido;
            Ver("BtnInstalarWarp", e == EstadoWarp.SinInstalar);
            Ver("BtnAbrirWarp", e == EstadoWarp.SinConfigurar || e == EstadoWarp.ConError);
            Ver("BtnActivarRuta", listo);
            Q<Button>("BtnActivarRuta").Content = e == EstadoWarp.Encendido ? "Volver a comparar" : "Activar ruta rápida";
            Ver("BtnApagarRuta", e == EstadoWarp.Encendido || e == EstadoWarp.Conectando);
            Q<CheckBox>("ChkAuto").Visibility = listo ? Visibility.Visible : Visibility.Collapsed;
        }

        void Ver(string boton, bool si) { Q<Button>(boton).Visibility = si ? Visibility.Visible : Visibility.Collapsed; }

        void Progreso(string titulo) { Q<TextBlock>("TxtWarpEstado").Text = titulo; Q<TextBlock>("TxtRuta").Text = ""; }

        // Evita que dos cambios de WARP se crucen y reinicia las mediciones, porque la ruta cambió.
        async Task Ocupar(Func<Task> accion)
        {
            if (ocupado) return;
            ocupado = true;
            var botones = new[] { "BtnActivarRuta", "BtnApagarRuta", "BtnInstalarWarp" };
            foreach (var b in botones) Q<Button>(b).IsEnabled = false;
            try { await accion(); }
            finally
            {
                ocupado = false;
                foreach (var b in botones) Q<Button>(b).IsEnabled = true;
                foreach (var f in filasValve.Concat(filasPropias))
                {
                    f.Muestras.Clear();
                    if (f.Candidatas.Count > 0) f.Ip = null;
                }
            }
        }

        async Task InstalarWarp()
        {
            resultado = "";
            try
            {
                await Ocupar(async () =>
                {
                    if (!await Warp.Instalar(Progreso)) resultado = "Instalación cancelada: no se cambió nada.";
                });
            }
            catch (Exception x) { resultado = "No se pudo instalar WARP: " + x.Message; }
            MostrarWarp(await Task.Run(() => Warp.Estado()));
        }

        async Task ActivarRuta()
        {
            if (FaceitAbierto())
            {
                resultado = "FACEIT está abierto, así que no enciendo WARP. Cierra FACEIT (también su ícono junto al reloj) y vuelve a intentarlo.";
                MostrarWarp(await Task.Run(() => Warp.Estado()));
                return;
            }
            if (Cs2Abierto())
            {
                resultado = "Cierra CS2 primero: cambiar la ruta ahora podría sacarte de la partida.";
                MostrarWarp(await Task.Run(() => Warp.Estado()));
                return;
            }
            if (regiones.Count == 0) { estado.Text = "Espera a que cargue la lista de servidores de Valve."; return; }
            encendidoPorAuto = false;
            try
            {
                await Ocupar(async () => MostrarRuta(await RutaRapida.Comparar(regiones, Progreso)));
            }
            catch (Exception x) { resultado = "No se pudo comparar: " + x.Message; }
            MostrarWarp(await Task.Run(() => Warp.Estado()));
        }

        public void MostrarRuta(Tuple<List<FilaRuta>, bool> r)
        {
            Q<ItemsControl>("ListaRuta").ItemsSource = r.Item1;
            Q<Grid>("CabRuta").Visibility = Visibility.Visible;
            resultado = r.Item2
                ? "WARP mejora tu ruta, así que quedó encendido. Ya puedes abrir CS2. Seguirá así aunque cierres Ping Sur."
                : "WARP no mejora tu ruta, así que lo dejé apagado. Tu ruta normal te conviene más.";
        }

        async Task ApagarRuta()
        {
            if (Cs2Abierto() && MessageBox.Show(v, "CS2 está abierto. Si estás en una partida, apagar WARP podría desconectarte. ¿Apagarlo igual?",
                "Ping Sur", MessageBoxButton.YesNo, MessageBoxImage.Warning) != MessageBoxResult.Yes) return;
            encendidoPorAuto = false;
            resultado = "";
            try { await Ocupar(() => Warp.Apagar()); }
            catch (Exception x) { resultado = x.Message; }
            MostrarWarp(await Task.Run(() => Warp.Estado()));
        }
        // Sale sola la primera vez que se abre el programa en cada PC.
        public Window Bienvenida()
        {
            Window b;
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("bienvenida.xaml"))
                b = (Window)XamlReader.Load(s);
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("warp.png"))
                ((Image)b.FindName("ImgWarp")).Source = System.Windows.Media.Imaging.BitmapFrame.Create(s,
                    System.Windows.Media.Imaging.BitmapCreateOptions.None, System.Windows.Media.Imaging.BitmapCacheOption.OnLoad);
            b.Resources = v.Resources;
            b.Owner = v;
            ((ItemsControl)b.FindName("ListaPasos")).ItemsSource = new[]
            {
                Tuple.Create("1", "Instala Cloudflare WARP", "Pulsa \"Instalar Cloudflare WARP\" y acepta el permiso de Windows. Es gratis. Si ya lo tienes, sigue con el paso 2."),
                Tuple.Create("2", "Abre WARP y acepta sus términos", "Su ícono es una nube y queda junto al reloj. En Modo, elige \"Tráfico y DNS (UDP)\"."),
                Tuple.Create("3", "Cierra CS2 y FACEIT", "Tu internet se corta unos segundos al cambiar de ruta."),
                Tuple.Create("4", "Pulsa \"Activar ruta rápida\"", "Mide tu ping con y sin WARP, y lo deja en \"Conectado\" solo si mejora."),
                Tuple.Create("5", "Abre CS2 y revisa tu ping en una partida", "Si vas a jugar en FACEIT, apaga WARP antes: no sabemos si lo permite.")
            };
            ((System.Windows.Documents.Hyperlink)b.FindName("LnkSteam")).RequestNavigate += (s, e) =>
                Process.Start(new ProcessStartInfo(e.Uri.AbsoluteUri) { UseShellExecute = true });
            ((Button)b.FindName("BtnEmpezar")).Click += (s, e) => b.Close();
            return b;
        }

        void Mostrar(string panel)
        {
            foreach (var p in new[] { "Ruta", "Servidores", "Dns", "Tunel" })
            {
                Q<Grid>("Panel" + p).Visibility = p == panel ? Visibility.Visible : Visibility.Collapsed;
                Q<Button>("BtnVer" + p).Opacity = p == panel ? 1 : 0.55;
            }
        }

        bool RouterMalo()
        {
            return router != null && router.Responde && (router.PerdidaPct >= 3 || router.VariacionMs > 5 || router.PromedioMs > 10);
        }

        async Task ProbarTunel()
        {
            var texto = Q<TextBlock>("TxtTunel");
            if (regiones.Count == 0) { texto.Text = "Espera a que cargue la lista de servidores de Valve."; return; }
            texto.Text = "Midiendo... tarda unos segundos. No uses internet para otra cosa mientras tanto.";
            tunel = await PruebaTunel.Hacer(regiones);
            Q<ItemsControl>("ListaTunel").ItemsSource = tunel;
            texto.Text = PruebaTunel.Concluir(tunel, RouterMalo());
        }

        void CopiarTunel()
        {
            if (tunel.Count == 0) { estado.Text = "Primero haz la prueba."; return; }
            var s = new StringBuilder("Ping Sur, " + DateTime.Now.ToString("dd-MM-yyyy HH:mm") + "\r\n");
            foreach (var f in new[] { router }.Concat(filasValve.Where(x => x.Region.Codigo == "scl")).Where(x => x != null))
                s.Append(f.Nombre + ": " + f.Ping + ", variación " + f.Variacion + ", pérdida " + f.Perdida + "\r\n");
            foreach (var f in tunel) s.Append(f.Nombre + ": directo " + f.Directo + ", con túnel " + f.Tunel + ". " + f.Veredicto + "\r\n");
            s.Append(Q<TextBlock>("TxtTunel").Text);
            Clipboard.SetText(s.ToString());
            estado.Text = "Resultado copiado. Pégalo donde quieras.";
        }

        async Task Cargar()
        {
            var reloj = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
            reloj.Tick += async (s, e) => await Tic();
            reloj.Start();
            while (regiones.Count == 0)
            {
                string fallo = null;
                try { regiones = await Task.Run(() => Valve.Descargar()); }
                catch (Exception x) { fallo = x.Message; }
                if (fallo == null) break;
                estado.Text = "No pude descargar la lista de Valve (" + fallo + "). Reintento en 10 segundos.";
                await Task.Delay(10000);
            }
            foreach (var r in regiones)
                filasValve.Add(new Fila
                {
                    Region = r, Nombre = r.Nombre, Candidatas = r.Ips,
                    Minimo = Valve.MinimoFisico(r) < 1 ? "~1 ms" : Valve.MinimoFisico(r).ToString("0") + " ms"
                });
            LeerBloqueo(true);
            Ordenar();
        }

        void Ordenar()
        {
            visibles.Clear();
            if (router != null) visibles.Add(router);
            foreach (var c in Valve.Sudamerica)
                foreach (var f in filasValve.Where(x => x.Region.Codigo == c)) visibles.Add(f);
            foreach (var f in filasPropias) visibles.Add(f);
            if (mundo.IsChecked == true)
                foreach (var f in filasValve.Where(x => !Valve.Sudamerica.Contains(x.Region.Codigo)).OrderBy(x => Valve.MinimoFisico(x.Region)))
                    visibles.Add(f);
        }

        async Task Tic()
        {
            if (midiendo) return;
            midiendo = true;
            try
            {
                await Task.WhenAll(visibles.ToArray().Select(f => f.Medir()));
                Diagnosticar();
            }
            catch (Exception x) { estado.Text = "Error al medir: " + x.Message; }
            midiendo = false;
        }

        void Diagnosticar()
        {
            var sud = filasValve.Where(f => Valve.Sudamerica.Contains(f.Region.Codigo) && f.Muestras.Count >= 5).ToList();
            if (sud.Count == 0) return;
            if (sud.All(f => !f.Responde))
            {
                diagnostico.Text = "Ningún servidor de Sudamérica responde. Revisa tu conexión a internet.";
                return;
            }
            if (RouterMalo())
            {
                diagnostico.Text = "El problema está en tu casa: la conexión con tu router es inestable. Usa cable de red en vez de WiFi y pausa las descargas; ningún programa de rutas arregla esto.";
                return;
            }
            var mala = sud.Where(f => f.Responde && f.PerdidaPct >= 3).Select(f => f.Nombre).ToList();
            if (mala.Count > 0)
            {
                diagnostico.Text = "Tu casa está bien, pero se pierden datos hacia: " + string.Join(", ", mala) + ". Es un problema de tu proveedor o de la ruta; elige otra región por ahora.";
                return;
            }
            var partes = new List<string>();
            foreach (var c in new[] { "eze", "gru" })
            {
                var f = sud.FirstOrDefault(x => x.Region.Codigo == c && x.Responde);
                if (f == null) continue;
                partes.Add((c == "eze" ? "Argentina" : "Brasil") + ": " + f.PromedioMs.ToString("0") + " ms, y el mínimo físico es " + Valve.MinimoFisico(f.Region).ToString("0") + " ms");
            }
            diagnostico.Text = "Tu conexión está estable. " + string.Join(". ", partes) + ". Los cables reales no van en línea recta, así que siempre se queda algo por encima de ese mínimo.";
        }

        void Marcar(params string[] codigos)
        {
            foreach (var f in filasValve) f.Elegido = codigos.Contains(f.Region.Codigo);
        }

        void LeerBloqueo(bool marcar)
        {
            var b = Firewall.Leer();
            if (b == null)
            {
                estado.Text = "Sin bloqueo: CS2 elige la región por su cuenta.";
                return;
            }
            var libres = regiones.Where(r => !b.Item1.Contains(r.Codigo)).ToList();
            if (marcar) foreach (var f in filasValve) f.Elegido = !b.Item1.Contains(f.Region.Codigo);
            estado.Text = "Bloqueo activo. Permitidos: " + string.Join(", ", libres.Select(r => r.Nombre)) + ". Reinicia CS2 si estaba abierto.";
            var esperadas = new HashSet<string>(regiones.Where(r => b.Item1.Contains(r.Codigo)).SelectMany(r => r.Ips));
            if (!esperadas.IsSubsetOf(b.Item2))
                estado.Text += " Valve cambió sus servidores: vuelve a aplicar para actualizar el bloqueo.";
        }

        async Task AplicarBloqueo()
        {
            var bloq = filasValve.Where(f => !f.Elegido).Select(f => f.Region.Codigo).ToList();
            if (filasValve.Count == 0) { estado.Text = "Espera a que cargue la lista de servidores."; return; }
            if (bloq.Count == filasValve.Count) { estado.Text = "Marca al menos un servidor antes de aplicar."; return; }
            if (bloq.Count == 0) { await QuitarBloqueo(); return; }
            if (await Elevar("--bloquear " + string.Join(",", bloq))) LeerBloqueo(false);
        }

        async Task QuitarBloqueo()
        {
            if (Firewall.Leer() == null) { estado.Text = "No hay ningún bloqueo activo."; return; }
            if (await Elevar("--desbloquear")) LeerBloqueo(false);
        }

        async Task AgregarServidor()
        {
            var caja = Q<TextBox>("TxtOtro");
            var nombre = caja.Text.Trim();
            // Acepta "ip:puerto", como en la consola del juego.
            if (nombre.Count(c => c == ':') == 1) nombre = nombre.Split(':')[0];
            if (nombre == "") { estado.Text = "Escribe una IP o un dominio."; return; }
            IPAddress ip = null;
            try { ip = (await System.Net.Dns.GetHostAddressesAsync(nombre)).FirstOrDefault(a => a.AddressFamily == AddressFamily.InterNetwork); }
            catch (SocketException) { }
            catch (ArgumentException) { }
            if (ip == null) { estado.Text = "No encontré ese servidor: " + nombre; return; }
            filasPropias.Add(new Fila { Nombre = nombre, Ip = ip.ToString() });
            caja.Text = "";
            Ordenar();
            estado.Text = "Agregado: " + nombre + ". Algunos servidores no contestan el ping aunque funcionen.";
        }

        List<string> VerDnsActual()
        {
            var n = Dns.Adaptador();
            var a = n == null ? new List<string>() : Dns.Actuales(n);
            dnsActual.Text = "DNS en uso ahora: " + (a.Count == 0 ? "ninguno" : string.Join(", ", a));
            Q<Button>("BtnRestaurarDns").Visibility = Dns.HayRespaldo() ? Visibility.Visible : Visibility.Collapsed;
            return a;
        }

        async Task MedirDns(bool forzar)
        {
            var a = VerDnsActual();
            if (a.Count > 0 && !dns.Any(d => d.Direcciones.Split(',')[0] == a[0]))
                dns.Insert(0, new FilaDns { Nombre = "El que usas ahora", Direcciones = string.Join(", ", a), Nota = "" });
            foreach (var d in dns.ToArray())
            {
                if (!forzar && d.Tiempo != "—") continue;
                d.Tiempo = "Midiendo...";
                var ip = d.Direcciones.Split(',')[0];
                var t = await Task.Run(() => Dns.Medir(ip));
                d.Tiempo = t.HasValue ? t.Value.ToString("0.0") + " ms" : "No responde";
            }
        }

        async Task AgregarDns()
        {
            var caja = Q<TextBox>("TxtDns");
            IPAddress ip;
            if (!IPAddress.TryParse(caja.Text.Trim(), out ip) || ip.AddressFamily != AddressFamily.InterNetwork || caja.Text.Count(c => c == '.') != 3)
            { estado.Text = "Escribe una dirección como 1.1.1.1."; return; }
            dns.Add(new FilaDns { Nombre = "Agregado por ti", Direcciones = ip.ToString(), Nota = "Usa solo uno de confianza" });
            caja.Text = "";
            await MedirDns(false);
        }

        async Task UsarDns()
        {
            var d = dns.FirstOrDefault(x => x.Elegido);
            if (d == null) { estado.Text = "Marca un DNS de la lista."; return; }
            if (d.Tiempo == "No responde") { estado.Text = "Ese DNS no responde: te quedarías sin navegar. Elige otro."; return; }
            if (await Elevar("--dns " + d.Direcciones.Replace(" ", "")))
            {
                estado.Text = "Listo: ahora usas " + d.Nombre + ". Puedes volver al anterior cuando quieras.";
                VerDnsActual();
            }
        }

        async Task RestaurarDns()
        {
            if (await Elevar("--dns-restaurar"))
            {
                estado.Text = "Listo: volviste a tu DNS anterior.";
                VerDnsActual();
            }
        }

        // Solo estos cambios piden permiso de administrador; medir no lo necesita.
        async Task<bool> Elevar(string args)
        {
            estado.Text = "Acepta el permiso de Windows para aplicar el cambio...";
            try
            {
                var p = Process.Start(new ProcessStartInfo(Assembly.GetExecutingAssembly().Location, args) { UseShellExecute = true, Verb = "runas" });
                await Task.Run(() => p.WaitForExit());
                if (p.ExitCode == 0) return true;
                estado.Text = "Windows no pudo aplicar el cambio.";
            }
            catch (Win32Exception x)
            {
                estado.Text = x.NativeErrorCode == 1223 ? "Cancelado: no se cambió nada." : "Error: " + x.Message;
            }
            return false;
        }

        static int Administrador(string[] a)
        {
            try
            {
                switch (a[0])
                {
                    case "--bloquear":
                        var cod = new HashSet<string>(a[1].Split(','));
                        var todas = Valve.Descargar();
                        var bloq = todas.Where(r => cod.Contains(r.Codigo)).ToList();
                        if (bloq.Count == 0 || bloq.Count == todas.Count) return 2;
                        Firewall.Aplicar(bloq);
                        return 0;
                    case "--desbloquear": Firewall.Quitar(); return 0;
                    case "--dns": Dns.Aplicar(a[1]); return 0;
                    case "--dns-restaurar": Dns.Restaurar(); return 0;
                }
                return 2;
            }
            catch (Exception x)
            {
                MessageBox.Show(x.Message, "Ping Sur", MessageBoxButton.OK, MessageBoxImage.Error);
                return 1;
            }
        }

        [STAThread]
        public static int Main(string[] args)
        {
            if (args.Length > 0) return Administrador(args);
            return new Application().Run(new App().Crear());
        }
    }
}
