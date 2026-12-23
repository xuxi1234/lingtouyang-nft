const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const rows=require('./catalog.json'),site='https://lingtouyang.sh/',base=site+'lty207/v1/'
assert.equal(rows.length,207)
const files=[],checks={}
function add(name,buf){
 const file='lty207/v1/'+name
 files.push({file,sha:crypto.createHash('sha1').update(buf).digest('hex'),size:buf.length})
 checks[name]=crypto.createHash('sha256').update(buf).digest('hex')
}
function json(name,obj){let buf=Buffer.from(JSON.stringify(obj));fs.writeFileSync(name,buf);add(name,buf)}
for(let f of ['avatar.jpg','card.jpg','qr.jpg'])add(f,fs.readFileSync(f))
json('collection.json',{name:'领头羊',symbol:'LTY',description:'2027 羊年，做自己的领头羊。共 207 张，角色座右铭为原创文案，不代表人物本人发言或背书。',external_link:site,image:base+'avatar.jpg',banner_image:base+'card.jpg'})
rows.forEach(([id,name,t,q],i)=>{
 assert.equal(id,String(i+1).padStart(3,'0'))
 assert(name&&t&&q)
 const img='p'+id+'.webp',data=fs.readFileSync('nft/'+img)
 assert(data.length<1000000)
 add(img,data)
 json((i+1)+'.json',{name:'领头羊 #'+id+' · '+name+' · '+t+'之羊',description:q+'\n\n角色座右铭为原创文案，不代表人物本人发言或背书。',image:base+img,external_url:site+'#nft-'+id,attributes:[{trait_type:'角色',value:name},{trait_type:'称号',value:t+'之羊'},{trait_type:'座右铭',value:q}]})
})
assert.equal(new Set(Object.values(checks)).size,files.length)
fs.writeFileSync('checks.json',JSON.stringify(checks,null,2))
fs.writeFileSync('added.json',JSON.stringify(files))
