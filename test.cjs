const {abi,bytecode}=require('./compile.cjs')
const assert=require('node:assert/strict'),{ContractFactory,BrowserProvider}=require('ethers')
async function test(){
const rpc=require('ganache').provider({chain:{chainId:56},logging:{quiet:true}})
const provider=new BrowserProvider(rpc),s=await provider.getSigner(),a=await s.getAddress(),b=await (await provider.getSigner(1)).getAddress()
const base='https://example.org/lingtouyang/metadata/'
const c=await new ContractFactory(abi,bytecode,s).deploy(base)
const receipt=await c.deploymentTransaction().wait()
assert.equal(receipt.logs.length,200)
assert.equal(await c.totalSupply(),200n)
assert.equal(await c.balanceOf(a),200n)
for(const iface of ['0x80ac58cd','0x780e9d63','0x5b5e139f'])assert(await c.supportsInterface(iface))
for(let i=1;i<=200;i++){
assert.equal(await c.tokenURI(i),base+i+'.json')
assert.equal(c.interface.parseLog(receipt.logs[i-1]).args[2],BigInt(i))
}
for(let i of [0,201])await assert.rejects(c.tokenURI(i))
await (await c.transferFrom(a,b,100)).wait()
assert.equal(await c.ownerOf(99),a)
assert.equal(await c.ownerOf(101),a)
assert.equal(await c.tokenOfOwnerByIndex(b,0),100n)
assert.equal(await c.tokenOfOwnerByIndex(a,99),101n)
console.log('200 IDs, metadata, transfers OK. Local gas:',String(receipt.gasUsed))
await rpc.disconnect()
}
test().catch(e=>{console.error(e.message.slice(0,600));process.exit(1)})
