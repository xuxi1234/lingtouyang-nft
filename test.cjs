const {abi,bytecode}=require('./compile.cjs')
const assert=require('node:assert/strict'),{ContractFactory,BrowserProvider}=require('ethers')
async function test(){
const a='0x4578bf10327216A288DA09bB0ae6d304964EFd5a'
const rpc=require('ganache').provider({wallet:{unlockedAccounts:[a]},chain:{chainId:56},logging:{quiet:true}})
const provider=new BrowserProvider(rpc),s=await provider.getSigner(),sender=await s.getAddress(),b=await (await provider.getSigner(1)).getAddress()
provider.pollingInterval=50
const base='https://lingtouyang.sh/lty207/v1/'
await rpc.request({method:'evm_setAccountBalance',params:[a,'0x470de4df820000']})
const c=await new ContractFactory(abi,bytecode,await provider.getSigner(a)).deploy(base)
const receipt=await c.deploymentTransaction().wait()
assert.equal(receipt.contractAddress,'0x48bdEe7EEF141399E594a97663e9d998843694BD')
assert.equal(receipt.logs.length,207)
assert.equal(await c.totalSupply(),207n)
assert.equal(await c.RECIPIENT(),a)
assert.equal(await c.balanceOf(sender),0n)
assert.deepEqual(Array.from(await c.tokensOfOwner(a)),Array.from({length:207},(_,i)=>BigInt(i+1)))
assert.equal(await c.balanceOf(a),207n)
for(const iface of ['0x80ac58cd','0x780e9d63','0x5b5e139f'])assert(await c.supportsInterface(iface))
for(let i=1;i<=207;i++){
assert.equal(await c.tokenURI(i),base+i+'.json')
const event=c.interface.parseLog(receipt.logs[i-1])
assert.equal(event.name,'Transfer')
assert.equal(event.args[0],require('ethers').ZeroAddress)
assert.equal(event.args[1],a)
assert.equal(event.args[2],BigInt(i))
}
for(let i of [0,208])await assert.rejects(c.tokenURI(i))
await assert.rejects(c.connect(s).transferFrom.staticCall(a,b,100))
await rpc.request({method:'evm_setAccountBalance',params:[a,'0xde0b6b3a7640000']})
await (await c.connect(await provider.getSigner(a)).transferFrom(a,b,100)).wait()
assert.equal(await c.ownerOf(99),a)
assert.equal(await c.ownerOf(101),a)
assert.equal(await c.tokenOfOwnerByIndex(b,0),100n)
assert.equal(await c.tokenOfOwnerByIndex(a,99),101n)
console.log('207 IDs, metadata, transfers OK. Local gas:',String(receipt.gasUsed))
await rpc.disconnect()
}
test().catch(e=>{console.error(e.message.slice(0,600));process.exit(1)})

