const fs=require('node:fs')
const base=new URL(process.argv[2])
if(base.protocol!=='https:'||base.search||base.hash||!base.href.endsWith('/')||base.username||base.password)throw Error('Provide HTTPS image directory ending in /')
fs.mkdirSync('metadata',{recursive:true})
function write(id,obj){fs.writeFileSync('metadata/'+id+'.json',JSON.stringify(obj,null,2))}
const common={description:'领头羊 · 2027 羊年纪念系列',external_url:'https://lingtouyang.sh/'}
write('collection',{...common,name:'领头羊',image:base.href+'1.png'})
for(let id=1;id<=200;id++)write(id,{...common,name:'领头羊 #'+String(id).padStart(3,'0'),image:base.href+id+'.png',attributes:[{trait_type:'编号',value:id},{trait_type:'系列',value:'2027 羊年'}]})
