# 发布与审核 Discover 投稿

## 第一次发布

1. 站点功能改造由维护者在可信分支上执行 `npm run check`，按官网原有流程审核代码和生成物。本次是基础设施变更。新工作流需要先进入默认分支，才可用基准分支代码验证之后的投稿。
2. 合并到 `main` 会触发已有 Cloudflare Pages 生产部署。验证 `/discover/`、`/zh-hans/discover/`、`/discover/submit/` 和一个项目的编辑入口。PR 预览只在 runner 内生成，不发布测试内容。不要在投稿 PR 中运行部署流程。
3. 由无仓库写权限的 GitHub 账号创建一个真实候选项目的 fork PR。确认工作流 `Discover submissions` 里的检查 `Discover PR` 正常运行，旧版 PR 可通过更新分支触发。初次贡献可能需要维护者批准运行。确认目标分支和改动文件再批准。
4. 在 GitHub 的 `main` 规则中将 `Discover PR` 设为必需检查，开启代码所有者审核并在关键变更后重新审核。建议要求与最新基准分支保持同步。`.github/CODEOWNERS` 分配给 `@xlryan`，变更审核人时同步更新。文件本身只负责请求审核，不会强制拦截合并。
5. 现有 `store-sync.yml` 会直接向 `main` 写入已核验的 Apple 报价。配置限制前核对这条任务能否继续工作。需要时先把价格同步改为走受审 PR。避免给所有工作流授予绕过权限。该仓库的自动更新和分支保护由仓库所有者决定。

## 每份投稿

- 只接受一个普通文件的新增、修改或删除。只读工作流从基准提交加载验证器，核实 GitHub 测试合并提交的两个父提交，只取经过校验的 JSON，再用基准代码执行 `npm run check`。不需要 Cloudflare 令牌、安装依赖或执行投稿项目的代码。对无关的站点 PR，此检查跳过目录验证，不代表已完成站点代码审查。
- 核对检查摘要和 Files changed。仓库命名空间匹配只是一条提示。组织项目需核实公开维护者身份。域名、仓库变更和下架应从原官网、原仓库或已有维护者证明复核。普通用户提交的事实修正可核实原始依据。
- 核对官网是否仍指向原项目、许可、价格、使用场景、限制与各语种是否一致。不接受返佣、强制互链和广告排名。缺信息就请求作者在原分支补齐。只合并审核通过的版本。
- 作者无需提交生成物。部署时重新构建 `public/`。刚合并的目录和 Git 中的静态快照可能有差异，在本机先执行 `npm run check` 再查看预览。用户可用 `npm run dev` 访问 http://localhost:8080/zh-hans/discover/ 。
- 新项目、改名或撤下后，核对目标语言页面、目录和 sitemap。若需要撤回，审核并合并只还原该条目的反向 PR。不要通过手改 HTML 或覆盖全库回滚其他人的更新。

## 自动化边界

`content/discover/` 只存第三方项目。每个条目会生成八种语言的独立页面、每个语种两张分享图、条目 JSON 和编辑入口。缺失的文案逐字段回退到英文。列表、同类推荐、搜索词、站点地图和统计白名单均由源数据构建。首页优先展示 LocalSend、jq 和 Immich，项目撤下时自动补位。自研产品目录、购买入口、商店报价、隐私与客服页独立维护。

详情页只在有明确后续任务时推荐自研产品。由维护者在 `scripts/discover.mjs` 的 `pairings` 中核对项目标识、官方仓库、产品和任务，并在 `scripts/discover-copy.mjs` 提供八种语言的任务说明。仓库地址变化、产品未上线或缺少商店地址时，构建会自动隐藏推荐。新投稿默认没有自研产品推荐，无需作者填写额外字段。

安装 AI 投稿指引时只需将仓库 `skills/lesstk-discover` 文件夹复制到个人的 `~/.codex/skills/lesstk-discover`，也可直接使用网页提供的提示词。项目作者不需要安装任何代理或授权本站访问 GitHub 账号。

## 数据观察

沿用 `source_metrics` 表，不需要迁移。`discover` 和 `discover:submit` 分别代表列表和投稿页，`discover:<slug>` 代表详情页。`engaged` 和 `deep` 沿用全站会话去重口径，无法据此统计页面浏览总数。详情页的官网、仓库、自研产品跳转分别计入 `website`、`repository` 和 `app`，不计为商店下载。没有外部脚本读取表单或搜索词。

访客在同一标签页点击自研产品推荐，15 秒内直接打开对应产品页，并在当次访问内首次点击该页的 App Store 入口时，会为原项目记一条 `store:<产品 slug>:store` 或 `store:<产品 slug>:cn`。这项计数写入 `outbound`，不会重复增加全站商店点击或转化会话。新标签页、刷新或中途访问其他页面可能使归因缺失。只能据此观察商店点击，无法确定安装或付款。

```sql
SELECT day, source, app, target, SUM(outbound) AS clicks
FROM source_metrics
WHERE app LIKE 'discover:%'
  AND (target IN ('website', 'repository', 'app') OR target LIKE 'store:%')
GROUP BY day, source, app, target
ORDER BY day DESC, clicks DESC
```
