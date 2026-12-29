// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
interface Pink {
 struct Lock {uint id;address token;address owner;uint amount;uint created;uint first;uint tge;uint cycle;uint rate;uint withdrawn;string description;}
 function getLockById(uint) external view returns(Lock memory);
}
interface Register {function locks(uint) external view returns(address,uint,uint,bool);}
interface NFT {
 function balanceOf(address) external view returns(uint);
 function transferFrom(address,address,uint) external;
 function safeTransferFrom(address,address,uint) external;
}
interface Random {
 function calculateRequestPriceNative(uint32,uint32) external view returns(uint);
 function requestRandomWordsInNative(uint32,uint16,uint32,bytes calldata) external payable returns(uint);
}
contract Vault {
 address public immutable guardian;
 NFT public constant cards=NFT(0x48bdEe7EEF141399E594a97663e9d998843694BD);
 Pink constant pink=Pink(0x407993575c91ce7643a4d4cCACc9A98c36eE1BBE);
 Register constant registry=Register(0xD6aa1190a26D70de66D0a56bB6615CD40c7FFd82);
 address constant token=0xe6013Abc2AFEDfa1846AF1EFE3ee4dbe63047777;
 Random public constant wrapper=Random(0x471506e6ADED0b9811D05B8cAc8Db25eE839Ac94);
 uint constant UNIT=1e24;
 uint32 constant LIMIT=75000;
 uint public constant MAX_PRICE=0.000015 ether;
 uint public reserved;
 uint public drawn;
 uint public delivered;
 uint public head;
 uint public tail;
 bool public live;
 bool public paused;
 bool private busy;
 struct Order {address user;uint8 quantity;bool ready;bool settled;bool sent;uint requestId;uint word;uint packed;}
 mapping(uint=>Order) public orders;
 struct Backup {uint key;uint word;uint deadline;bool arrived;}
 mapping(uint=>Backup) public backups;
 event BackupRequested(uint indexed index,uint key,uint deadline);
 event BackupReady(uint indexed index,uint key,uint word);
 event Carried(uint indexed index,uint indexed source);
 uint public pulse;
 uint public pulseUntil;
 event RecoveryRequested(uint indexed index,uint indexed key,uint until);
 function canRequest() public view returns(bool){
  return tail==0||orders[tail].ready||(block.timestamp>=backups[tail].deadline+1 days&&block.timestamp>=pulseUntil);
 }
 // Reserve a public recovery round only after every earlier window closed.
 // The next request cannot compete with this round. No accepted answer can be replaced.
 function recoverQueue() external guard {
  require(tail!=0&&!orders[tail].ready&&canRequest()&&!backups[tail].arrived);
  require(!(reserved==207&&head+1==tail));
  uint price=quote();
  require(price>0&&price<=MAX_PRICE&&address(this).balance>=(207-reserved)*2*MAX_PRICE+price,"reserve");
  bytes memory args=abi.encodeWithSelector(bytes4(keccak256("VRF ExtraArgsV1")),true);
  uint key=wrapper.requestRandomWordsInNative{value:price}(LIMIT,12,1,args);
  require(key!=0&&sequence[key]==0);
  pulse=key;pulseUntil=block.timestamp+2 days;sequence[key]=tail;
  emit RecoveryRequested(tail,key,pulseUntil);
 }
 function resolveBackup() public {
  uint i=tail; Backup storage b=backups[i];
  require(i>0&&!orders[i].ready&&b.arrived&&block.timestamp>=b.deadline);
  _record(i,b.word);
 }
 function _record(uint index,uint word) private {
  orders[index].ready=true;orders[index].word=word;emit RandomReady(index,word);
 }
 // Only strictly expired orders without either response may depend on a later draw.
 function carry(uint index,uint source) external {
  require(index>0&&index<source&&source<=tail&&orders[source].ready);
  require(!orders[index].ready&&backups[index].deadline+1 days<=block.timestamp);
  require(!backups[index].arrived);
  // The chain of missing responses must be continuous. Step backwards from source.
  require(source==index+1);
  _record(index,uint(keccak256(abi.encode(address(this),index,orders[source].word))));
  emit Carried(index,source);
 }
 mapping(uint=>uint) public used;
 mapping(address=>uint) public lifetime;
 mapping(uint=>uint) public sequence;
 mapping(uint=>uint) public pool;
 mapping(address=>uint[]) private history;
 event Reserved(uint indexed index,address indexed user,uint request,uint count);
 event RandomReady(uint indexed index,uint word);
 event Opened(uint indexed index,address indexed user,uint packed);
 event Delivered(uint indexed index,address indexed user);
 event Pause(bool status);
 modifier guard(){require(!busy);busy=true;_;busy=false;}
 modifier admin(){require(msg.sender==guardian);_;}
 constructor(address g){require(block.chainid==56 && g!=address(0));guardian=g;}
 receive() external payable{}
 // Pre-activation recovery only. Never allow the guardian to choose live inventory.
 function recover(uint[] calldata ids) external admin guard {
  require(!live); for(uint i;i<ids.length;i++)cards.transferFrom(address(this),guardian,ids[i]);
 }
 function activate() external admin guard {
  require(!live && cards.balanceOf(address(this))==207 && address(this).balance>=418*MAX_PRICE);live=true;
 }
 function pause(bool v) external admin {paused=v;emit Pause(v);}
 function refund() external admin guard {
  require(!live||delivered==207);
  (bool ok,)=payable(guardian).call{value:address(this).balance}("");require(ok);
 }
 function tickets(address a) external view returns(uint[] memory){return history[a];}
 function activeCap(address a,uint id) public view returns(uint){
  (address holder,uint principal,uint end,bool active)=registry.locks(id);
  if(!active||holder!=a||end<=block.timestamp)return 0;
  Pink.Lock memory p=pink.getLockById(id);
  if(p.id!=id||p.token!=token||p.owner!=a||p.first<=block.timestamp||p.withdrawn!=0)return 0;
  return p.amount<principal?p.amount:principal;
 }
 function credit(address a,uint id) public view returns(uint){
  uint cap=activeCap(a,id);
  return used[id]>=cap?0:cap-used[id];
 }
 function quote() public view returns(uint){return wrapper.calculateRequestPriceNative(LIMIT,1);}
 function request(uint[] calldata ids,uint8 qty) external guard {
  require(live&&!paused&&qty>0&&qty<=8&&reserved+qty<=207&&ids.length<=128);
  require(canRequest(),"previous VRF pending");
  if(tail!=0&&!orders[tail].ready&&backups[tail].arrived)resolveBackup();
  uint need=qty*UNIT;uint total;uint previous;
  for(uint i;i<ids.length;i++){
   require(ids[i]>previous,"sorted unique IDs");previous=ids[i];
   uint cap=activeCap(msg.sender,ids[i]);total+=cap;
   uint value=used[ids[i]]>=cap?0:cap-used[ids[i]];
   uint take=value>need?need:value;
   if(take!=0){used[ids[i]]+=take;need-=take;}
  }
  require(need==0 && total>=(lifetime[msg.sender]+qty)*UNIT,"insufficient locks");
  lifetime[msg.sender]+=qty;
  uint price=quote(); require(price>0&&price<=MAX_PRICE&&address(this).balance>=2*price,"VRF budget");
  uint index=++tail;reserved+=qty;
  Order storage o=orders[index];o.user=msg.sender;o.quantity=qty;history[msg.sender].push(index);
  bytes memory args=abi.encodeWithSelector(bytes4(keccak256("VRF ExtraArgsV1")),true);
  uint key=wrapper.requestRandomWordsInNative{value:price}(LIMIT,12,1,args);
  require(key!=0&&sequence[key]==0);o.requestId=key;sequence[key]=index;
  uint second=wrapper.requestRandomWordsInNative{value:price}(LIMIT,12,1,args);
  require(second!=0&&sequence[second]==0); sequence[second]=index;
  backups[index]=Backup(second,0,block.timestamp+1 days,false);
  emit BackupRequested(index,second,block.timestamp+1 days);
  emit Reserved(index,msg.sender,key,qty);
 }
 // No token transfers or external calls inside the callback.
 function rawFulfillRandomWords(uint key,uint[] calldata words) external {
  require(msg.sender==address(wrapper));uint index=sequence[key];
  Order storage o=orders[index];
  if(index==0||words.length!=1)return;
  Backup storage b=backups[index];
  if(key==pulse){
   if(!o.ready&&block.timestamp<pulseUntil)_record(index,words[0]);
  }else if(key==o.requestId){
   if(!o.ready&&block.timestamp<b.deadline)_record(index,words[0]);
  }else if(key==b.key&&!b.arrived&&block.timestamp<b.deadline+1 days){
   b.arrived=true;b.word=words[0];emit BackupReady(index,key,words[0]);
  }
 }
 // The last holder owns the entire remainder, so no random choice exists.
 function finishRemainder() external guard {
  require(reserved==207&&head+1==tail&&!orders[tail].ready&&canRequest());
  require(!backups[tail].arrived&&block.timestamp>=backups[tail].deadline+1 days);
  _record(tail,0);_settle(1);
 }
 function _settle(uint maxOrders) internal {
  require(maxOrders>0&&maxOrders<=6);
  while(maxOrders!=0&&head<tail){maxOrders--;
   Order storage o=orders[head+1];if(!o.ready)break;
   uint packed;
   for(uint i;i<o.quantity;i++){
    uint n=207-drawn++;uint j;uint attempt;
    // Rejection sampling then remove by swap with the last remaining slot.
    uint discard=addmod(type(uint).max,1,n);
    do{j=uint(keccak256(abi.encode(o.word,o.requestId,i,attempt++)));}while(j<discard);
    j%=n;
    uint value=pool[j];if(value==0)value=j+1;
    uint last=pool[n-1];pool[j]=last==0?n:last;
    packed|=value<<(i*8);
   }
   o.packed=packed;o.settled=true;emit Opened(++head,o.user,packed);
  }
 }
 function settle(uint maxOrders) external guard {_settle(maxOrders);}
 function collect(uint index) external guard {
  Order storage o=orders[index];
  if(!o.settled&&index==head+1&&o.ready)_settle(1);
  require(o.settled&&!o.sent);
  o.sent=true;delivered+=o.quantity;
  for(uint i;i<o.quantity;i++)cards.safeTransferFrom(address(this),o.user,(o.packed>>(8*i))&255);
  emit Delivered(index,o.user);
 }
}
