// Renderiza cuadros exactos (60 fps, 1080x1920) sin GPU. Uso: node render.cjs <carpeta de cuadros> <parte> <partes> [paso]
// Salta los cuadros ya hechos, así que se puede cortar y retomar. Después: bash scripts/unir.sh <carpeta>
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),[out,k,n]=[process.argv[2],+process.argv[3],+process.argv[4]];
const M={'.html':'text/html','.js':'text/javascript','.json':'application/json'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)){r.writeHead(403);return r.end()}fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1',async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1080,height:1920}});
 p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?render`);await p.evaluate(()=>studio.ready);fs.mkdirSync(out,{recursive:true});
 const N=await p.evaluate(()=>Math.round(studio.duration*studio.fps)),t0=Date.now();let c=0;
 for(let i=k;i<N;i+=n){const f=`${out}/f_${String(i).padStart(5,'0')}.jpg`;if(fs.existsSync(f))continue;await p.evaluate(t=>studio.seek(t),i/60);await p.screenshot({path:f+'.tmp',type:'jpeg',quality:96});fs.renameSync(f+'.tmp',f);if(++c%25===0)console.log(k,i,'/',N,((Date.now()-t0)/c/1000).toFixed(2),'s por cuadro')}
 console.log('parte',k,'lista');await b.close();srv.close()});
