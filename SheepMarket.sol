// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

interface ILeader {
    function ownerOf(uint256 id) external view returns (address);
    function transferFrom(address from,address to,uint256 id) external;
    function safeTransferFrom(address from,address to,uint256 id) external;
}

/// @notice Fixed-price escrow, only for the original 207 LTY tokens. No admin or fees.
contract SheepMarket {
    ILeader public constant nft = ILeader(0x48bdEe7EEF141399E594a97663e9d998843694BD);
    struct Ask { address seller; uint96 price; uint256 version; }
    mapping(uint256=>Ask) public asks;
    uint256 public revision;
    uint256 public sales;
    uint256 public volume;
    bool private locked;
    event Listed(uint256 indexed id,address indexed seller,uint96 price,uint256 version);
    event Cancelled(uint256 indexed id,address indexed seller);
    event Sold(uint256 indexed id,address indexed seller,address indexed buyer,uint96 price);
    modifier guard() {
        require(!locked,"busy");
        locked=true;
        _;
        locked=false;
    }
    constructor(){
        require(block.chainid==56 && address(nft).code.length>0,"wrong network");
    }
    function list(uint256 id,uint96 price) external guard {
        require(id>=1 && id<=207 && price>0 && asks[id].seller==address(0),"invalid");
        require(nft.ownerOf(id)==msg.sender,"not owner");
        nft.transferFrom(msg.sender,address(this),id);
        asks[id]=Ask(msg.sender,price,++revision);
        emit Listed(id,msg.sender,price,revision);
    }
    function reprice(uint256 id,uint256 version,uint96 price) external guard {
        Ask storage a=asks[id];
        require(a.seller==msg.sender && a.version==version && price>0,"invalid");
        a.price=price;
        a.version=++revision;
        emit Listed(id,msg.sender,price,revision);
    }
    function cancel(uint256 id,uint256 version) external guard {
        Ask memory a=asks[id];
        require(a.seller==msg.sender && a.version==version,"invalid");
        delete asks[id];
        nft.transferFrom(address(this),msg.sender,id);
        emit Cancelled(id,msg.sender);
    }
    function buy(uint256 id,uint256 version) external payable guard {
        Ask memory a=asks[id];
        require(a.seller!=address(0) && a.seller!=msg.sender && a.version==version && msg.value==a.price,"invalid");
        delete asks[id];
        sales++;
        volume+=msg.value;
        nft.safeTransferFrom(address(this),msg.sender,id);
        (bool ok,)=payable(a.seller).call{value:msg.value}("");
        require(ok,"payment failed");
        emit Sold(id,a.seller,msg.sender,a.price);
    }
    function snapshot() external view returns(uint256,uint256,Ask[207] memory rows){
        for(uint256 i=0;i<207;i++)rows[i]=asks[i+1];
        return(sales,volume,rows);
    }
}
