# Rules（Mihomo 原生适配规则集）

本目录存放 Mihomo 原生文本规则集，由 [`tools/sync_surge_rules.py`](../tools/sync_surge_rules.py) 从上游 [AMEKIN/Surge](https://github.com/AMEKIN/Surge/tree/main/rules) 自动转换同步，经 GitHub Actions 每日定时更新（亦可在 Actions 页面随时手动触发）。

- **统一 Raw 前缀**：`https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/<分桶>/<文件名>`

---

## 分桶与 `rule-providers` 格式对照

| 目录 | 上游来源 | Mihomo `behavior` | `format` | 转换说明 |
| :--- | :--- | :--- | :--- | :--- |
| [`domain/`](./domain/) | Surge `DOMAIN-SET` | `domain` | `text` | `.example.com` 自动转为 `+.example.com`（同时匹配根域与子域） |
| [`classical/`](./classical/) | Surge `RULE-SET` | `classical` | `text` | 保留标准域名、通配符与 IP 规则，自动过滤 Mihomo 不支持的 Surge 专属条目（如 `USER-AGENT`） |
| [`ip/`](./ip/) | Surge `rules/ip/` | `classical` | `text` | 保留 `IP-CIDR`、`IP-CIDR6`、`IP-ASN` 并统一补齐 `no-resolve` |

> [!TIP]
> 如果你单独引用了 `rules/ip/` 中的规则，请确认配置中已提供 ASN 数据库（如 `geox-url.asn` 指向 `GeoLite2-ASN.mmdb`），否则其中的 `IP-ASN` 条目将无法生效；引用时请置于所有域名规则之后并附带 `no-resolve`。

---

## 独立引用模板

```yaml
rule-providers:
  Google:
    type: http
    behavior: domain
    format: text
    url: "https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/domain/Google.list"
    path: ./ruleset/amekin/domain/Google.list
    interval: 86400

  AI:
    type: http
    behavior: classical
    format: text
    url: "https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/AI.list"
    path: ./ruleset/amekin/classical/AI.list
    interval: 86400

  IP-Telegram:
    type: http
    behavior: classical
    format: text
    url: "https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/ip/Telegram.list"
    path: ./ruleset/amekin/ip/Telegram.list
    interval: 86400

rules:
  - RULE-SET,AI,AI
  - RULE-SET,Google,Google
  # ...（此处放置中国大陆直连域名规则）...
  - RULE-SET,IP-Telegram,Telegram,no-resolve
  - GEOIP,PRIVATE,DIRECT
  - GEOIP,CN,DIRECT
  - MATCH,Proxy
```

---

## 一、`domain/` 高效纯域名规则（`behavior: domain`）

| 规则文件 | 用途 | Raw 订阅链接 |
| :--- | :--- | :--- |
| [`domain/Amazon.list`](./domain/Amazon.list) | Amazon 服务 | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/domain/Amazon.list` |
| [`domain/Google.list`](./domain/Google.list) | Google 服务 | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/domain/Google.list` |
| [`domain/Microsoft.list`](./domain/Microsoft.list) | Microsoft 服务 | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/domain/Microsoft.list` |
| [`domain/Youtube.list`](./domain/Youtube.list) | YouTube 服务 | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/domain/Youtube.list` |
| [`domain/ChinaDomainSet.list`](./domain/ChinaDomainSet.list) | 中国大陆直连域名（留档） | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/domain/ChinaDomainSet.list` |

---

## 二、`classical/` 常规服务与专项规则（`behavior: classical`）

### 1. 主力服务规则

| 分类 | 规则文件 | 配套 `ip/` |
| :--- | :--- | :--- |
| **广告预拦截** | [`classical/REJECT.list`](./classical/REJECT.list) | — |
| **AI 与开发** | [`classical/AI.list`](./classical/AI.list)、[`classical/Github.list`](./classical/Github.list)、[`classical/Cloudflare.list`](./classical/Cloudflare.list) | [`ip/Cloudflare.list`](./ip/Cloudflare.list) |
| **区域 / 通用** | [`classical/Abroad.list`](./classical/Abroad.list) | — |
| **苹果与流媒体** | [`classical/Apple.list`](./classical/Apple.list)、[`classical/Netflix.list`](./classical/Netflix.list)、[`classical/Bilibili.list`](./classical/Bilibili.list)、[`classical/Twitch.list`](./classical/Twitch.list) | [`ip/Apple.list`](./ip/Apple.list)、[`ip/Netflix.list`](./ip/Netflix.list)、[`ip/Bilibili.list`](./ip/Bilibili.list)、[`ip/Twitch.list`](./ip/Twitch.list) |
| **社交与社区** | [`classical/Telegram.list`](./classical/Telegram.list)、[`classical/Discord.list`](./classical/Discord.list)、[`classical/X.list`](./classical/X.list)、[`classical/Meta.list`](./classical/Meta.list)、[`classical/Reddit.list`](./classical/Reddit.list)、[`classical/Pixiv.list`](./classical/Pixiv.list)、[`classical/Naver.list`](./classical/Naver.list)、[`classical/ForumGame.list`](./classical/ForumGame.list)（巴哈姆特） | [`ip/Telegram.list`](./ip/Telegram.list)、[`ip/X.list`](./ip/X.list)、[`ip/Meta.list`](./ip/Meta.list) |
| **游戏与日区** | [`classical/Steam.list`](./classical/Steam.list)、[`classical/Epic.list`](./classical/Epic.list)、[`classical/Hoyoverse.list`](./classical/Hoyoverse.list)、[`classical/Niconico.list`](./classical/Niconico.list)、[`classical/DMM.list`](./classical/DMM.list) | [`ip/Steam.list`](./ip/Steam.list)、[`ip/Hoyoverse.list`](./ip/Hoyoverse.list) |
| **金融与运营商** | [`classical/bybit.list`](./classical/bybit.list)、[`classical/kark.list`](./classical/kark.list)（Krak / Kraken）、[`classical/okx.list`](./classical/okx.list)、[`classical/CUniq.list`](./classical/CUniq.list) | — |

<details>
<summary>展开复制全部主力 classical 规则的 Raw 链接</summary>

```text
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/REJECT.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/AI.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Github.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Cloudflare.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Abroad.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Apple.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Netflix.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Bilibili.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Twitch.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Telegram.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Discord.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/X.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Meta.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Reddit.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Pixiv.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Naver.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/ForumGame.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Steam.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Epic.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Hoyoverse.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Niconico.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/DMM.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/bybit.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/kark.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/okx.list
https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/CUniq.list
```

</details>

### 2. 小众与日服手游专项规则

| 游戏名称 | 规则文件 | Raw 订阅链接 |
| :--- | :--- | :--- |
| ネコぱら セカイコネクト | [`classical/NekoparaSekaiConnect.list`](./classical/NekoparaSekaiConnect.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/NekoparaSekaiConnect.list` |
| ステラソラ | [`classical/StellaSoraJP.list`](./classical/StellaSoraJP.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/StellaSoraJP.list` |
| ドラゴンクエストスマッシュグロウ | [`classical/DoragonKuesuto.list`](./classical/DoragonKuesuto.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/DoragonKuesuto.list` |
| レリオン：NPCたちの生存記 | [`classical/RELLION-NPC-Survival.list`](./classical/RELLION-NPC-Survival.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/RELLION-NPC-Survival.list` |
| Dragon Village 3 | [`classical/DragonVillage3.list`](./classical/DragonVillage3.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/DragonVillage3.list` |
| メメントモリ（MementoMori） | [`classical/MementoMori.list`](./classical/MementoMori.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/MementoMori.list` |
| ドットアビス | [`classical/Dottoabisu.list`](./classical/Dottoabisu.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Dottoabisu.list` |
| 無職転生【クロエコ】 | [`classical/Kuroeko.list`](./classical/Kuroeko.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Kuroeko.list` |

### 3. 留档与备用规则

<details>
<summary>展开查看 classical 留档规则及 Raw 链接</summary>

| 规则文件 | Raw 订阅链接 |
| :--- | :--- |
| [`classical/AppleDirect.list`](./classical/AppleDirect.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/AppleDirect.list` |
| [`classical/China.list`](./classical/China.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/China.list` |
| [`classical/ChinaKeyword.list`](./classical/ChinaKeyword.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/ChinaKeyword.list` |
| [`classical/DeepSeek.list`](./classical/DeepSeek.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/DeepSeek.list` |
| [`classical/Giffgaff.list`](./classical/Giffgaff.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Giffgaff.list` |
| [`classical/Paypay.list`](./classical/Paypay.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Paypay.list` |
| [`classical/PrimeVideo.list`](./classical/PrimeVideo.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/PrimeVideo.list` |
| [`classical/Speedtest.list`](./classical/Speedtest.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Speedtest.list` |
| [`classical/Unity.list`](./classical/Unity.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/Unity.list` |
| [`classical/qBittorrent.list`](./classical/qBittorrent.list) | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/classical/qBittorrent.list` |

</details>

---

## 三、`ip/` 裸 IP / ASN 兜底规则（`behavior: classical`）

| 规则文件 | 对应主规则 | Raw 订阅链接 |
| :--- | :--- | :--- |
| [`ip/Apple.list`](./ip/Apple.list) | `classical/Apple.list` | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/ip/Apple.list` |
| [`ip/Bilibili.list`](./ip/Bilibili.list) | `classical/Bilibili.list` | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/ip/Bilibili.list` |
| [`ip/Cloudflare.list`](./ip/Cloudflare.list) | `classical/Cloudflare.list` | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/ip/Cloudflare.list` |
| [`ip/Hoyoverse.list`](./ip/Hoyoverse.list) | `classical/Hoyoverse.list` | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/ip/Hoyoverse.list` |
| [`ip/Meta.list`](./ip/Meta.list) | `classical/Meta.list` | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/ip/Meta.list` |
| [`ip/Netflix.list`](./ip/Netflix.list) | `classical/Netflix.list` | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/ip/Netflix.list` |
| [`ip/Steam.list`](./ip/Steam.list) | `classical/Steam.list` | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/ip/Steam.list` |
| [`ip/Telegram.list`](./ip/Telegram.list) | `classical/Telegram.list` | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/ip/Telegram.list` |
| [`ip/Twitch.list`](./ip/Twitch.list) | `classical/Twitch.list` | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/ip/Twitch.list` |
| [`ip/X.list`](./ip/X.list) | `classical/X.list` | `https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules/ip/X.list` |
