import {build} from 'esbuild';
import {readFileSync as read, writeFileSync as write, mkdirSync as mkdir} from 'node:fs';
const r=await build({entryPoints:['app/src/app.js'],loader:{'.svg':'dataurl','.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'},format:'iife',bundle:true,write:false,minify:true,legalComments:'inline',target:'es2020'});
const html=read('app/src/index.html','utf8').replace('/*STYLE*/',()=>read('app/src/style.css','utf8')).replace('/*APP*/',()=>r.outputFiles[0].text.replaceAll('</script>','<\\/script>')).replace('<!--LICENSE-->',()=>'<!--\n'+read('node_modules/three/LICENSE','utf8')+'\n-->');
mkdir('public',{recursive:true});
write('public/index.html',html);
