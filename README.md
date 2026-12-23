# 领头羊 · 207 张 NFT

2026 年 12 月 23 日已在 BNB Smart Chain 主网（56）发行。编号 1–207，构造时一次铸造，无额外增发、公开铸造或合约修改 URI 的入口。无需连接钱包即可浏览图鉴。

- [合约 0x48bdEe7EEF141399E594a97663e9d998843694BD](https://bscscan.com/address/0x48bdEe7EEF141399E594a97663e9d998843694BD)
- [发行交易](https://bscscan.com/tx/0xb78f6c58c3627500cfb483ea3c3635f8b5ebd5ce75390af0bacca0074e3a96db)
- 初始接收地址与部署钱包均为 `0x4578bf10327216A288DA09bB0ae6d304964EFd5a`
- 发行消耗 1,894,682 Gas，实际费用 0.0000947341 BNB
- [官网图鉴](https://lingtouyang.sh/#nft) · [合集元数据](https://lingtouyang.sh/lty207/v1/collection.json)

## 验证与维护

Node 22 下执行 `npm ci --ignore-scripts`，然后运行 `node verify.cjs` 只读核对主网回执、207 条铸造事件、初始接收地址、当前余额和示例 URI。`npm test` 使用本地模拟链。发行已结束，勿重复部署。

图片和元数据由官网托管。保留 lty207/v1/ 下所有 418 个文件，checks.json 保存 SHA-256 校验值。座右铭为原创角色文案，不代表人物发言或背书。合约未独立审计。TokenPocket 官方认证需单独确认。

## 羊市 · 零平台费 NFT 交易中心

[交易中心](https://lingtouyang.sh/market.html) · [市场合约](https://bscscan.com/address/0xa449De902578c9A039deE8F1c2C29a228C79cc73) · [部署交易](https://bscscan.com/tx/0x005a609c1e00abd19de07f0a36f84b103a165defefecee0539c75d8f757ee4c2)

- BSC 主网唯一支持上述 LTY 合集。以 BNB 固定价交易，合约不收平台费，不设管理员或升级入口。卖家收取 100% 成交款。链上操作消耗 Gas。
- 使用交易页单张授权后调用 list 挂牌，NFT 进入合约托管。不要直接将 NFT 转入合约，否则可能无法取回。未挂牌时可撤销单张授权。挂牌后可改价或撤单，成交前撤单会将 NFT 退回卖家。
- 每次新挂单和改价生成新版本。购买时必须匹配当前版本和完整价格。成交时同一笔交易内交付 NFT 并向卖家付款。请使用能接收 BNB 的钱包作为卖家。买家合约地址必须能安全接收 ERC-721。
- 合约未进行独立审计。核对链、合集、编号、合约与金额后再签名。无需导入私钥。
- 在仓库根目录运行 `node market-test.cjs` 测试本地交易，运行 `node market-deploy.cjs verify` 只读核对链上运行时代码与市场状态。编译器为 Solidity 0.8.30，目标 paris，优化 200 次。市场已经部署，不要再次部署。
