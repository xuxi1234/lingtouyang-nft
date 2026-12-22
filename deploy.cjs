const {abi,bytecode}=require('./compile.cjs')
const {Wallet,JsonRpcProvider,ContractFactory,getAddress,parseEther,formatEther,getCreateAddress}=require('ethers')
const assert=require('node:assert/strict')
const env=process.env
async function check(url,json){
 const res=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error'})
 assert(res.ok)
 if(!json){assert(res.headers.get('content-type')?.startsWith('image/'));await res.body.cancel();return}
 const data=await res.json()
 assert(data.name&&data.image.startsWith('https://'))
 await check(data.image,false)
}
async function run(){
 const base=new URL(env.BASE)
 assert(base.protocol==='https:'&&!base.username&&!base.password&&!base.search&&!base.hash&&base.href.endsWith('/'))
 const sender=getAddress(env.SENDER),nonce=Number(env.NONCE)
 assert(env.NONCE&&Number.isSafeInteger(nonce)&&nonce>=0)
 const rpc=new JsonRpcProvider('https://bsc-dataseed.bnbchain.org',56)
 assert.equal(BigInt(await rpc.send('eth_chainId',[])),56n)
 const factory=new ContractFactory(abi,bytecode)
 const tx=await factory.getDeployTransaction(base.href)
 const expected=getCreateAddress({from:sender,nonce})
 const recipient='0x4578bf10327216A288DA09bB0ae6d304964EFd5a'
 assert.notEqual(sender,recipient)
 console.log('BSC 56 | 200 NFTs to',recipient,'| gas payer',sender,'| contract',expected)
 await check(base.href+'collection.json',true)
 for(let i=1;i<=200;i+=5)await Promise.all(Array.from({length:5},(_,k)=>check(base.href+(i+k)+'.json',true)))
 assert.equal(await rpc.getTransactionCount(sender,'pending'),nonce)
 const gasLimit=(await rpc.estimateGas({...tx,from:sender}))*12n/10n
 const gasPrice=(await rpc.getFeeData()).gasPrice
 const fee=gasLimit*gasPrice
 console.log('Fee ceiling in BNB',formatEther(fee))
 assert(fee>0n&&fee<=parseEther(env.LIMIT)&&fee<=await rpc.getBalance(sender))
 if(env.CONFIRM!=='MINT200-'+expected)return console.log('Preflight only')
 const wallet=new Wallet(env.DEPLOYER_KEY,rpc)
 assert.equal(wallet.address,sender)
 const sent=await wallet.sendTransaction({...tx,value:0n,chainId:56,nonce,gasPrice,gasLimit,type:0})
 console.log('Transaction',sent.hash)
 const receipt=await sent.wait(3)
 assert.equal(receipt.contractAddress,expected)
 const c=factory.attach(expected).connect(rpc)
 assert.equal(await c.totalSupply(),200n)
 assert.equal(await c.RECIPIENT(),recipient)
 assert.equal(await c.balanceOf(recipient,{blockTag:receipt.blockNumber}),200n)
 const logs=receipt.logs.filter(log=>log.address===expected)
 assert.equal(logs.length,200)
 for(const [i,log] of logs.entries()){
   const event=c.interface.parseLog(log)
   assert.equal(event.name,'Transfer')
   assert.equal(event.args[0],require('ethers').ZeroAddress)
   assert.equal(event.args[1],recipient)
   assert.equal(event.args[2],BigInt(i+1))
 }
 console.log('Verified 200 mint events',expected)
}
run().catch(()=>{console.error('Stopped. Check inputs, metadata, funds, nonce and chain receipts before retrying.');process.exitCode=1})
