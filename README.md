# 领头羊 · 200 张 NFT

BSC 主网（56）部署草稿。当前方案在构造函数中一次铸造 1–200 到指定地址 `0x4578bf10327216A288DA09bB0ae6d304964EFd5a`，固定总量，没有后续增发、公开售卖或修改 URI 的入口。使用 ERC721A 4.3.0，提供 ERC-721、Metadata、Enumerable 和 contractURI。TP 钱包收录及显示需实测。尚未审计。

## 操作

1. 先确认 NFT 接收地址、200 张图片及命名。多地址分发需另行处理。部署钱包只放本次 Gas，不要使用持有其他资产的主钱包。
2. 在 Node 22 下执行 `npm ci --ignore-scripts` 及 `npm test`。运行 `node metadata.cjs https://example.org/images/` 生成 200 份编号 JSON 和 collection.json。示例网址必须换成真实目录。图片为 1.png 至 200.png。发布到持久、公开可读、无需登录且不重定向的 HTTPS 目录。合约锁定目录，不锁定服务器内容。
3. Actions → LTY BSC 200 → Run workflow。输入部署钱包公开地址、当前 nonce、元数据目录和最高 BNB 手续费预算。首次留空 confirm，只校验资源、链、nonce、余额与 Gas。
4. 核对预计合约地址、资产内容、费用和收件人。不要在聊天、仓库文件、工作流输入或日志中粘贴私钥。可在受信任的本地环境运行 deploy.cjs，或仅在 GitHub Actions Secrets 设置临时专用钱包的 LTY_DEPLOYER_KEY。仓库中能修改工作流的人有可能动用该密钥。
5. 仅在确认铸造后用相同参数并在 confirm 填写 MINT200- 后紧接预检的校验和合约地址。一次执行包含部署和全部铸造，交易不可撤回。不要更换 nonce 重试，先在 BscScan 核对交易。完成后删除 Secret，妥善保存钱包备份。
