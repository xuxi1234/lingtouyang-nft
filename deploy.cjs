const {abi,bytecode}=require('./compile.cjs')
const {Wallet,JsonRpcProvider,ContractFactory,getAddress,parseEther,formatEther,getCreateAddress}=require('ethers')
const assert=require('node:assert/strict')
const env=process.env
const checks=require('./checks.json')
const root='https://lingtouyang.sh/lty207/v1/'
async function verifyAssets(){
 const files=Object.keys(checks)
 assert.equal(files.length,418)
 for(let i=0;i<files.length;i+=6)await Promise.all(files.slice(i,i+6).map(async name=>{
  assert(/^(?:[0-9]+\.json|p[0-9]{3}\.webp|collection\.json|(?:avatar|card|qr)\.jpg)$/.test(name))
  const res=await fetch(root+name,{signal:AbortSignal.timeout(20000),redirect:'error'})
  assert.equal(res.status,200)
  assert(res.headers.get('content-type')?.startsWith(name.endsWith('.json')?'application/json':'image/'))
  assert.equal(require('node:crypto').createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('hex'),checks[name])
 }))
}
async function run(){
 const base=new URL(root)
 const sender=getAddress(env.SENDER),nonce=Number(env.NONCE)
 assert(env.NONCE&&Number.isSafeInteger(nonce)&&nonce>=0)
 const rpc=new JsonRpcProvider('https://bsc-dataseed.bnbchain.org',56)
 assert.equal(BigInt(await rpc.send('eth_chainId',[])),56n)
 const factory=new ContractFactory(abi,bytecode)
 const tx=await factory.getDeployTransaction(base.href)
 const expected=getCreateAddress({from:sender,nonce})
 const recipient='0x4578bf10327216A288DA09bB0ae6d304964EFd5a'
 assert.notEqual(sender,recipient)
 console.log('BSC 56 | 207 NFTs to',recipient,'| gas payer',sender,'| contract',expected)
 await verifyAssets()
 assert.equal(await rpc.getCode(expected),'0x')
 assert.equal(await rpc.getTransactionCount(sender,'latest'),nonce)
 assert.equal(await rpc.getTransactionCount(sender,'pending'),nonce)
 const gasLimit=(await rpc.estimateGas({...tx,from:sender}))*12n/10n
 const gasPrice=(await rpc.getFeeData()).gasPrice
 const fee=gasLimit*gasPrice
 console.log('Fee ceiling in BNB',formatEther(fee))
 assert(fee>0n&&fee<=parseEther("0.001")&&fee<=await rpc.getBalance(sender))
 if(!env.CONFIRM)return console.log('Preflight only')
 assert.equal(env.CONFIRM,'MINT207-'+expected)
 assert.equal(env.GITHUB_RUN_ATTEMPT||'1','1')
 const wallet=new Wallet(env.DEPLOYER_KEY.trim(),rpc)
 assert.equal(wallet.address,sender)
 const sent=await wallet.sendTransaction({...tx,value:0n,chainId:56,nonce,gasPrice,gasLimit,type:0})
 console.log('Transaction',sent.hash)
 const receipt=await sent.wait(3)
 assert.equal(receipt.status,1)
 assert.equal(receipt.contractAddress,expected)
 const c=factory.attach(expected).connect(rpc)
 assert.equal(await c.totalSupply(),207n)
 assert.equal(await c.RECIPIENT(),recipient)
 assert.equal(await c.balanceOf(recipient,{blockTag:receipt.blockNumber}),207n)
 const logs=receipt.logs.filter(log=>log.address===expected)
 assert.equal(logs.length,207)
 for(const [i,log] of logs.entries()){
   const event=c.interface.parseLog(log)
   assert.equal(event.name,'Transfer')
   assert.equal(event.args[0],require('ethers').ZeroAddress)
   assert.equal(event.args[1],recipient)
   assert.equal(event.args[2],BigInt(i+1))
 }
 console.log('Verified 207 mint events',expected)
}
if(require.main===module)run().catch(()=>{console.error('Stopped. Check inputs, metadata, funds, nonce and chain receipts before retrying.');process.exitCode=1})

module.exports={verifyAssets}

