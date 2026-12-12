const h=require('http'),fs=require('fs'),p=require('path'),r=p.join(__dirname,'..');const t={'.html':'text/html;charset=utf-8','.glb':'model/gltf-binary','.js':'text/javascript','.mp3':'audio/mpeg'};
h.createServer((q,s)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u=='/')u='/index.html';const f=p.join(r,u);if(!f.startsWith(r)||!fs.existsSync(f)){s.statusCode=404;return s.end()}s.setHeader('content-type',t[p.extname(f)]||'application/octet-stream');s.setHeader('cache-control','no-store');
  if(p.extname(f)==='.mp3'){
    const size=fs.statSync(f).size,range=/^bytes=(\d+)-(\d*)$/.exec(q.headers.range);
    s.setHeader('Accept-Ranges','bytes');
    if(range){
      const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),size-1):size-1;
      if(start>end){s.writeHead(416,{'Content-Range':'bytes */'+size});return s.end()}
      s.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});
      return fs.createReadStream(f,{start,end}).pipe(s)
    }
    s.setHeader('Content-Length',size)
  }
  fs.createReadStream(f).pipe(s)}).listen(5179,'127.0.0.1');
