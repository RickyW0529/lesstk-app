# SEO 与产品资料

应用名称、上架状态、平台、商店链接和定价模式取自 `content/apps/*.json`。每款应用的 `discovery.priceLabel` 和 `privacyLabel` 用于首页卡片与各语言的 `llms.txt`。可用 `spec` 补充可核对的技术参数。上架应用还需填写 `applicationCategory`。Lesstk SSH 的 `storeName` 是 AI Server，两者使用同一个软件标识和同一条商店记录。

首页标题、描述、工作室简介和 FAQ 的英文原文在 `content/seo.json`，其余语言在 `content/locales/`。FAQ 页面文字和 JSON-LD 共用同一组问答。更新商店名称、平台或付费权益时，同时核对这组文案。已上架应用的链接来自各自的 `appStoreUrl`，语言与商店地区分别选择。

## TODO 待确认的商业信息

| 产品 | 待确认项目 | 当前处理 |
| --- | --- | --- |
| What Happens Next? | TODO 补充美区买断金额、币种，其他地区如需展示则分别核价 | 已确认一次购买包含 8 个故事。Offer 只写购买说明和商店地址，省略金额及币种 |
| Lesstk SSH、Lesstk Mood、Quaver、Lesstk Video Compressor | TODO 如需列出内购价格，补充 SSH Pro 月付、年付、终身版，Mood Lifetime、视频压缩 Pro 和 Quaver Pro 的分区价格与币种 | 美区基础下载免费。价格 0 仅对应基础下载，付费权益另述。Quaver 网页版单独计费 |
| Pick、Paper | TODO 确认各自最低操作系统版本、最终试用条款、买断金额、币种和正式商店链接 | 开发中，保留计划说明，无商店报价 |
| TidySense | TODO 确认最终售价、授权设备数和正式购买链接 | 资料中的 19 美元、最多两台 Mac 是计划，尚未开放销售 |

商店价格确认后再为付费项目填写 `offers.price` 和 `offers.priceCurrency`，并同步可见文案与测试。页面不发布占位符或猜测的价格。详见 [Google 软件应用标记说明](https://developers.google.com/search/docs/appearance/structured-data/software-app)。

## 发布前验证

执行 `npm run check`，从源文件重建 `public/`。检查包含标题层级、各语言的 canonical 和 hreflang 互指、商店链接、FAQ 与 JSON-LD 逐项比对，以及各语言的 llms.txt 链接。根目录 robots.txt 使用统一的通配规则允许抓取，覆盖 GPTBot、OAI-SearchBot、ClaudeBot、PerplexityBot 和 Google-Extended。站点统计中的机器人过滤不影响页面访问。

发布后检查 [站点地图](https://lesstk.app/sitemap.xml)、[抓取规则](https://lesstk.app/robots.txt) 和 [产品索引](https://lesstk.app/llms.txt)，并核对各语言页面源码。搜索引擎是否收录、展示增强结果或引用页面由各平台决定。
