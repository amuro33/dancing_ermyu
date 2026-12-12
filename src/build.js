// src 조각을 합쳐 index.html을 만든다
const fs=require('fs'),r=f=>fs.readFileSync(__dirname+'/'+f,'utf8').replace(/\r\n/g,'\n');
const js=r('visual.js').replace('//@sea\n',()=>r('sea.js')+r('beach.js')).replace('//@surface\n',()=>r('surface.js'))+r('sound.js')+r('rules.js')+r('ranking.js')+r('ui.js');
fs.writeFileSync(__dirname+'/../index.html',r('head.html')+js+'}\n</script>\n</body>\n</html>\n');
fs.writeFileSync(__dirname+'/check.mjs','{'+js+'}');
