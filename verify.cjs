const {JsonRpcProvider,Contract,ZeroAddress,formatEther}=require('ethers')
const assert=require('node:assert/strict')
const {abi}=require('./compile.cjs')
const addr='0x48bdEe7EEF141399E594a97663e9d998843694BD',owner='0x4578bf10327216A288DA09bB0ae6d304964EFd5a',hash='0xb78f6c58c3627500cfb483ea3c3635f8b5ebd5ce75390af0bacca0074e3a96db'
async function verify(endpoint){
 const rpc=new JsonRpcProvider(endpoint,56)
 const r=await rpc.getTransactionReceipt(hash)
 assert.equal(r.status,1)
 assert.equal(r.contractAddress,addr)
 assert.equal(r.from,owner)
 const c=new Contract(addr,abi,rpc)
 assert.equal(await c.totalSupply(),207n)
 console.log('Block',r.blockNumber,'creation verified')
 assert.equal(r.logs.length,207)
 for(let i=0;i<207;i++){
  const log=r.logs[i]
  assert.equal(log.address,addr)
  const event=c.interface.parseLog(log)
  assert.equal(event.name,'Transfer')
  assert.deepEqual(Array.from(event.args),[ZeroAddress,owner,BigInt(i+1)])
 }
 const balance=await c.balanceOf(owner)
 console.log('207 events verified. Current recipient balance',String(balance))
 const ids=await c.tokensOfOwner(owner,{gasLimit:10000000})
 assert.equal(BigInt(ids.length),balance)
 console.log('Block',r.blockNumber,'Fee BNB',formatEther(r.fee),'Supply 207 | original recipient now holds',ids.length)
 for(const i of [1,100,207])assert.equal(await c.tokenURI(i),'https://lingtouyang.sh/lty207/v1/'+i+'.json')
 console.log('Confirmed issuance, 207 transfers and sample URIs')
 rpc.destroy()
}
;(async()=>{
 for(const endpoint of ['https://bsc-dataseed.bnbchain.org','https://bsc-rpc.publicnode.com','https://bsc-dataseed1.binance.org']){
  try{await verify(endpoint);process.exit(0)}catch(e){console.log(endpoint,e.message.slice(0,450))}
 }
 process.exit(1)
})()
