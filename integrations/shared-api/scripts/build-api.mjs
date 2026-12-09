import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await build({entryPoints:['worker/index.js'],outfile:'dist/server/index.js',bundle:true,platform:'browser',conditions:['workerd','browser','import'],format:'esm',target:'es2022',minify:true});
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Built READ+ Worker ESM.');
