# 领头羊 · 207 张 NFT

BSC 主网（56），ERC721A 4.3.0，编号 1–207。构造时一次性全部铸给 `0x4578bf10327216A288DA09bB0ae6d304964EFd5a`，无后续增发、公开销售、管理员或 URI 修改入口。合约未做独立审计。仓库提交不代表已发行。TP 认证需单独申请和审核。

## 发布前核验

- Node 22 下执行 `npm ci --ignore-scripts` 和 `npm test`。
- 官网必须持续保留 https://lingtouyang.sh/lty207/v1/ 目录下的 418 个文件。域名和服务器内容依赖维护，链上仅固定 URL。checks.json 记录 SHA-256。catalog.json 源自生产图鉴，座右铭为原创文案。
- 如需重建，在当前目录放置 avatar.jpg、card.jpg、qr.jpg 及 nft/p001.webp 至 nft/p207.webp，运行 `node metadata.cjs` 后检查 checks.json 未变化。TP 三种适配图仅作配套素材。
- Actions 中手动运行 LTY public deployer preflight，仅从仓库 Secret LINGTOUYANGNFT 获取公开地址，查询余额和 nonce。不得把私钥放进工作流输入。确认部署钱包就是指定收件人且 nonce 为 0，核查 BscScan 历史，排除已部署或待确认的相同系列。
- 运行 LTY BSC 207，填写部署钱包公开地址和 nonce，先留空 confirm。脚本核验全部资源、网络、余额、nonce 和部署地址，预计 Gas 加 20% 余量，总费用上限 0.001 BNB。
- 仅在上述预检通过且确认发行时，用相同参数手动运行，confirm 填写 MINT207- 后紧接预计合约校验和地址。交易不可撤回。等待 3 次确认，逐条验证铸造日志、接收余额和总量。广播后如任务中断，先核查原交易，不要更换 nonce 重发。完成后移除专用 Secret 并保管好钱包备份。
