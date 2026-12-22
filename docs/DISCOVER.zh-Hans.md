# 把项目提交到 lesstk Discover

[English](../CONTRIBUTING.md) · [发现工具](https://lesstk.app/zh-hans/discover/) · [提交项目](https://lesstk.app/zh-hans/discover/submit/) · [字段规范](discover.schema.json)

每个项目只需要维护 **一份 JSON 文件**。投稿免费，不强制互链。官网负责生成八种语言的页面、搜索索引、分享图和站点地图。收录的产品由原作者提供服务和支持。

## 用网页投稿

1. 在「发现」里搜索项目名或检查 [现有文件](https://github.com/xlryan/lesstk-app/tree/main/content/discover)。已有项目请进入详情页点「建议修改」，可保留现有译文。
2. 打开「提交项目」，填写名称、官网、分类、定价、开源情况和三段英文。简介写功能，使用场景写一个具体任务，使用限制写清平台、成本或其他约束。其他语言可选，缺失内容会回退到英文。
3. 查看右侧预览，通过检查后复制 JSON。点 GitHub 按钮并登录，按提示创建自己的副本。新建或编辑 `content/discover/<slug>.json`，将 JSON 粘贴到文件中。核对文件路径和扩展名只出现一次。
4. 提交到你的分支，向 `xlryan/lesstk-app` 的 `main` 发起 Pull Request（PR）。标题可以写 `Discover: add my-tool`。按模板提供官网、你与项目的关系、能证明身份的公开链接及变更原因。请勿把邮箱往来、密钥或私人资料放进公开 PR。
5. 在 Checks 中查看 `Discover PR`。如有错误，继续在同一分支改这个文件，原 PR 会自动更新。检查通过后由编辑核实项目和链接，合并后自动构建发布。

浏览器只在本地生成草稿。打开 GitHub 不会自动发出 PR。也可以[直接在 GitHub 新建文件](https://github.com/xlryan/lesstk-app/new/main/content/discover)，按 [jq 的示例](../CONTRIBUTING.md#entry-format) 替换为自己的信息。不要提交网页、脚本、图标或其他项目的文件。

## 使用终端或 AI 助手

在基于最新上游 `main` 的个人 Fork 中运行以下命令。需要 Node.js 22，无需安装项目依赖。

```sh
git switch -c discover/my-tool
npm run discover:new -- my-tool
npm run discover:check
git add -- content/discover/my-tool.json
git diff --cached --stat
git commit -m "Discover: add my-tool"
git push -u origin HEAD
```

把 `my-tool` 换成项目的英文短名。然后在 GitHub 向上游发 PR。用 AI 助手可以直接粘贴以下要求，并附上项目官网和仓库。

> 请按 [lesstk Discover 投稿指南](https://github.com/xlryan/lesstk-app/blob/main/skills/lesstk-discover/SKILL.md) 核对我的公开项目资料，先查重，生成或更新唯一的项目 JSON，验证后给我文件差异、依据和 PR 草稿。定价或授权不明确时先问我。未经确认不要发布。

## 收录与维护

- 支持开发、服务器、本地 AI、摄影、音视频、效率六类。工具应可实际使用。接受开源、免费和付费产品。公开代码需要有开源许可才标记为开源，开源项目须填 GitHub 仓库。
- 定价字段为 `free`、`freemium` 或 `paid`。仅提供限时试用的付费工具选 `paid`。
- 每条使用 UTF-8，最大 16 KiB。每个英文简介 20–160 字符，场景 20–220 字符，限制 12–180 字符。仅写单行纯文本。翻译按语种填写，至少提供该语种的简介。完整字段与示例见[规范](../CONTRIBUTING.md#entry-format)。
- 不接受返佣链接、短链、跟踪参数、付费排名、镜像搬运或虚构测评。建议修正资料时请附官方依据。
- 更新时保持文件名和短名不变。保留准确译文，更新或去除已过时的译文。变更域名、转移仓库或撤下项目时，附原官网或原仓库的公开证明。撤下时只删除对应 JSON 并提交 PR。发现域名异常可联系 [hello@lesstk.app](mailto:hello@lesstk.app)。
- 发布后可从项目详情页复制「Featured on lesstk」徽章放到 README，完全自愿。
