// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
import "erc721a/contracts/extensions/ERC721AQueryable.sol";

contract Leader is ERC721AQueryable {
    address public constant RECIPIENT = 0x4578bf10327216A288DA09bB0ae6d304964EFd5a;
    string private base;
    uint256 public constant CAP = 207;

    constructor(string memory uri) ERC721A(unicode"领头羊", "LTY") {
        require(block.chainid == 56, "BSC only");
        require(bytes(uri).length > 8 && bytes(uri)[bytes(uri).length-1] == "/", "invalid base");
        base = uri;
        _safeMint(RECIPIENT, CAP);
    }

    function _startTokenId() internal pure override returns(uint256){ return 1; }
    function _baseURI() internal view override returns(string memory){ return base; }
    function tokenURI(uint256 id) public view override(ERC721A,IERC721A) returns(string memory){
        return string.concat(super.tokenURI(id), ".json");
    }
    function contractURI() external view returns(string memory){ return string.concat(base,"collection.json"); }

    function supportsInterface(bytes4 id) public view override(ERC721A,IERC721A) returns(bool){
        return id == 0x780e9d63 || super.supportsInterface(id);
    }
    function tokenByIndex(uint256 i) external pure returns(uint256){
        require(i < CAP, "index"); return i+1;
    }
    function tokenOfOwnerByIndex(address who,uint256 i) external view returns(uint256){
        return this.tokensOfOwner(who)[i];
    }
}

