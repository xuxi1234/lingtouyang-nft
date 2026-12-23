const fs=require('node:fs'),solc=require('solc')
const input={language:'Solidity',sources:{'SheepMarket.sol':{content:fs.readFileSync('SheepMarket.sol','utf8')}},settings:{optimizer:{enabled:true,runs:200},evmVersion:'paris',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}}
const result=JSON.parse(solc.compile(JSON.stringify(input),{import:name=>({contents:fs.readFileSync('node_modules/'+name,'utf8')})}))
if(result.errors?.some(e=>e.severity==='error'))throw Error(result.errors.map(e=>e.formattedMessage).join('\n'))
const {abi,evm}=result.contracts['SheepMarket.sol'].SheepMarket
module.exports={abi,runtime:"0x"+evm.deployedBytecode.object,bytecode:'0x'+evm.bytecode.object}
