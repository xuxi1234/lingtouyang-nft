const {abi,bytecode,runtime}=require('./market-compile.cjs'),e=require('ethers'),assert=require('node:assert/strict')
;(async()=>{
const addr='0xa449De902578c9A039deE8F1c2C29a228C79cc73',nft='0x48bdEe7EEF141399E594a97663e9d998843694BD'
const p=new e.JsonRpcProvider('https://bsc-dataseed.bnbchain.org',56)
assert.equal(BigInt(await p.send('eth_chainId',[])),56n)
assert.equal(e.keccak256(bytecode),'0x91e373aa721345be1bbb054084ade5ea38c9b914d5e67bd4b350875fb28d5b93')
const verify=async()=>{
 assert.equal(await p.getCode(addr),runtime)
 const m=new e.Contract(addr,abi,p)
 assert.equal(await m.nft(),nft)
 const [sold,volume,asks]=await m.snapshot()
 console.log('Verified market',addr,'NFT',nft,'sold',String(sold),'volume',String(volume),'listed',asks.filter(a=>a.price>0n).length)
}
if(process.argv[2]==='verify'){await verify();return}
assert.equal(process.env.GITHUB_RUN_ATTEMPT,'1')
const wallet=new e.Wallet(process.env.DEPLOYER_KEY.trim(),p),from=wallet.address
assert.equal(from,'0x4578bf10327216A288DA09bB0ae6d304964EFd5a')
assert.equal(e.getCreateAddress({from,nonce:1}),addr)
assert.equal(await p.getCode(addr),'0x')
assert.equal(await p.getCode(from),'0x')
assert.equal(await new e.Contract(nft,['function totalSupply() view returns(uint256)'],p).totalSupply(),207n)
const gasLimit=await p.estimateGas({from,data:bytecode})*12n/10n,gasPrice=(await p.getFeeData()).gasPrice
const fee=gasLimit*gasPrice
console.log('Maximum BNB',e.formatEther(fee))
assert(fee>0n&&fee<=e.parseEther('0.001')&&fee<=await p.getBalance(from))
for(const tag of ['latest','pending'])assert.equal(await p.getTransactionCount(from,tag),1)
const tx=await wallet.sendTransaction({data:bytecode,value:0n,chainId:56,nonce:1,gasPrice,gasLimit,type:0})
console.log('Market transaction',tx.hash)
const r=await tx.wait(3)
assert.equal(r.status,1);assert.equal(r.contractAddress,addr);assert.equal(r.logs.length,0)
console.log('Block',r.blockNumber,'Fee BNB',e.formatEther(r.fee))
await verify()
})().catch(()=>{console.error('Deployment check failed. Inspect nonce and receipt before any further action.');process.exit(1)})
