# SEO 与产品资料

应用名称、上架状态、平台、商店链接和定价模式取自 `content/apps/*.json`。每款应用的 `discovery.priceLabel` 和 `privacyLabel` 用于首页卡片与各语言的 `llms.txt`。可用 `spec` 补充可核对的技术参数。上架应用还需填写 `applicationCategory`。Lesstk SSH 的 `storeName` 是 AI Server，两者使用同一个软件标识和同一条商店记录。

首页标题、描述、工作室简介和 FAQ 的英文原文在 `content/seo.json`，其余语言在 `content/locales/`。FAQ 页面文字和 JSON-LD 共用同一组问答。更新商店名称、平台或付费权益时，同时核对这组文案。已上架应用的链接来自各自的 `appStoreUrl`，语言与商店地区分别选择。

## App Store 价格核对记录

2026 年 12 月 21 日核对官网支持的 14 个商店地区。按地区查询 [Apple Lookup](https://itunes.apple.com/lookup?id=6841816432,6847154504,6754647237,6752542780,6841764234&country=us) 的商店 ID、上架状态、下载价、币种和详情链接，再逐区查看 App Store 页面列出的内购项目。下表的金额为商店原价，没有按汇率折算。横线代表该地区未上架。

- [Lesstk SSH（AI Server）](https://apps.apple.com/us/app/ai-server-ssh-monitoring/id6841816432) 可免费下载并保存 2 台主机。Pro 提供月付、年付与买断三种选择。
- [Lesstk Video Compressor](https://apps.apple.com/us/app/lesstk-video-compressor/id6847154504) 可免费下载，单条视频压缩无水印。Pro 一次买断，解锁批量压缩、总大小限制和保存预设，无需订阅。
- [Lesstk Mood](https://apps.apple.com/us/app/lesstk-mood/id6754647237) 可免费下载。Lifetime 为一次性内购。
- [Quaver](https://apps.apple.com/us/app/quaver-metronome-tuner/id6752542780) 可免费下载。Pro 为一次性内购，另有 7 天免费试用。各地列出的 6 款主题按件计价，同一地区内单价一致。网页版 Pro 单独计费。
- [What Happens Next?](https://apps.apple.com/us/app/what-happens-next-by-lesstk/id6841764234) 是一次性付费下载，包含 8 个故事，没有额外内购。

| 地区 | 币种 | SSH 月付 | SSH 年付 | SSH 买断 | 视频压缩 Pro 买断 | Mood 买断 | Quaver 买断 | 单款主题 | What Happens Next? |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| US | USD | 3.99 | 29.99 | 89.99 | 2.99 | 3.99 | 3.99 | 1.00 | 0.99 |
| CN | CNY | — | — | — | — | — | 28.00 | 8.00 | — |
| HK | HKD | 32.00 | 228.00 | 688.00 | 22.00 | 32.00 | 32.00 | 8.00 | 8.00 |
| TW | TWD | 120.00 | 990.00 | 2,990.00 | 90.00 | 120.00 | 120.00 | 30.00 | 30.00 |
| SG | SGD | 5.98 | 39.98 | 129.98 | 3.98 | 5.98 | 5.98 | 0.98 | 0.98 |
| JP | JPY | 600 | 5,000 | 15,000 | 500 | 600 | 600 | 150 | 150 |
| KR | KRW | 6,600 | 49,000 | 149,000 | 4,400 | 6,600 | 6,600 | 1,100 | 1,100 |
| DE | EUR | 3.99 | 34.99 | 99.99 | 2.99 | 3.99 | 3.99 | 1.00 | 0.99 |
| FR | EUR | — | — | — | 2.99 | 3.99 | 3.99 | 1.00 | 0.99 |
| ES | EUR | 3.99 | 34.99 | 99.99 | 2.99 | 3.99 | 3.99 | 1.00 | 0.99 |
| GB | GBP | 3.99 | 29.99 | 89.99 | 2.99 | 3.99 | 3.99 | 1.00 | 0.99 |
| CA | CAD | 4.99 | 39.99 | 119.99 | 3.99 | 4.99 | 4.99 | 1.00 | 0.99 |
| AU | AUD | 5.99 | 49.99 | 149.99 | 4.99 | 5.99 | 5.99 | 2.00 | 1.99 |
| MX | MXN | 89.00 | 599.00 | 1,999.00 | 69.00 | 89.00 | 89.00 | 19.00 | 19.00 |

### 更新价格

1. 通过 [Apple 查询接口](https://itunes.apple.com/lookup?id=6752542780&country=cn) 按 ID 和地区确认下载价、币种与实际商店地址。从对应地区的商品页内购清单核对各项金额。若页面跳转至 Today，不能把它当作商品页。
2. 更新 `content/store-prices.json` 和上表。`download` 对应下载价格，`monthly`、`yearly`、`lifetime`、`trial`、`theme` 分别记录月付、年付、买断、试用及单款主题。商店路径名称与美区不同时用 `storeSlug`，中国大陆使用清单中的 `appStoreUrlCN`。全量核对后再更新 `checkedAt`。
3. 页面文字和数字格式随所选语言变化。商店地区决定可用性、币种、金额和下载地址。没有地区信息时标明美区参考价。静态 HTML 与 llms.txt 使用标有地区的美区价格，JSON-LD 为各区分别提供带 eligibleRegion 的 Offer。Offer 的 price 仅描述下载价，内购金额写在 description 里。
4. 运行 `npm run check`，验证商店 ID、地区覆盖、币种、金额、各语言的报价和下载链接。官网显示核价快照，实际购买以 App Store 为准。

## TODO 待确认的商业信息

| 产品 | 待确认项目 | 当前处理 |
| --- | --- | --- |
| Pick、Paper | TODO 确认各自最低操作系统版本、最终试用条款、买断金额、币种和正式商店链接 | 开发中，保留计划说明，无商店报价 |
| TidySense | TODO 确认最终售价、授权设备数和正式购买链接 | 资料中的 19 美元、最多两台 Mac 是计划，尚未开放销售 |

页面不发布占位符或猜测的价格。详见 [Google 软件应用标记说明](https://developers.google.com/search/docs/appearance/structured-data/software-app)。

## 发布前验证

执行 `npm run check`，从源文件重建 `public/`。检查包含标题层级、各语言的 canonical 和 hreflang 互指、商店链接、FAQ 与 JSON-LD 逐项比对，以及各语言的 llms.txt 链接。根目录 robots.txt 使用统一的通配规则允许抓取，覆盖 GPTBot、OAI-SearchBot、ClaudeBot、PerplexityBot 和 Google-Extended。站点统计中的机器人过滤不影响页面访问。

发布后检查 [站点地图](https://lesstk.app/sitemap.xml)、[抓取规则](https://lesstk.app/robots.txt) 和 [产品索引](https://lesstk.app/llms.txt)，并核对各语言页面源码。搜索引擎是否收录、展示增强结果或引用页面由各平台决定。
