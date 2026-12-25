# Mihomo Ruleset & Clash Party Override

面向 **Mihomo 内核**（Clash Party / Windows / macOS / Linux）的轻量化 JavaScript 覆写模板与原生文本规则集。

全部规则以 **[AMEKIN/Surge](https://github.com/AMEKIN/Surge)** 为单一上游维护源，通过脚本与 GitHub Actions 每日自动转换同步为 Mihomo 原生格式；既可直接绑定 Clash Party 覆写脚本开箱使用，也可在自有配置中按需引用单份规则集。

> [!TIP]
> 如需 Apple 生态（Surge iOS / macOS / tvOS）配置模板、`512×512` 策略组 App 图标库或 iOS 面板诊断模块，请前往上游仓库 **[AMEKIN/Surge](https://github.com/AMEKIN/Surge)**。

---

## 按需选用

| 使用方式 | 适用场景 | 入口 |
| :--- | :--- | :--- |
| **方式 A｜Clash Party 一键覆写** | 保留客户端原有 DNS/TUN/测速配置，直接套用整套策略组与分流规则 | [`override/clash-party.js`](./override/clash-party.js) |
| **方式 B｜单独引用规则集** | 已有成熟配置，仅按需挑选部分 `rule-providers`（含 `domain` / `classical` / `ip`） | [`rules/README.md`](./rules/README.md) |

---

## 一、方式 A：Clash Party 一键覆写（3 步生效）

1. 打开 **Clash Party** → 左侧进入 **覆写（Override）** 页面。
2. 点击 **从 URL 导入**（或新建 JavaScript 覆写并粘贴源码），填入 Raw 链接：
   ```text
   https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/override/clash-party.js
   ```
3. 在 **订阅管理** 中编辑目标订阅，勾选绑定该覆写脚本（或在全局覆写中启用），保存并重载内核即可生效。

> [!NOTE]
> **零侵入覆写原则**：脚本仅接管 `proxy-groups`、`rule-providers` 与 `rules`（并在缺失时自动补齐 `geox-url.asn`），**不改动**你在客户端或订阅中设置的 DNS / DoH、Sniffer、TUN 模式、端口及 `unified-delay` 参数，完整保留原生连接与测速表现。

### 覆写脚本内容概览

- **策略组结构**（策略组图标引用 [AMEKIN/Surge/icons](https://github.com/AMEKIN/Surge/tree/main/icons) 中的 `512×512` PNG 图标）：
  - **总出口**：`Proxy`
  - **日常服务**：`AI`、`Abroad`、`Google`、`Telegram`、`Meta`、`Apple`（默认直连）、`Microsoft`（默认直连）
  - **流媒体影音**：`YouTube`、`Netflix`、`Bilibili`（默认直连）
  - **桌面游戏与日区内容**：`Steam`（默认直连）、`Epic`（默认直连）、`Game`（覆盖 `Hoyoverse` / `DMM` / `Niconico` / `ForumGame`）
  - **节点与地区测速**：`⚡ 自动测速`、`全部节点`（自动过滤剩余流量/到期提示行），以及放置在末尾的动态地区测速分组（港/日/新/美/台/韩/英，按订阅实际节点生成，测速采用纯 HTTP `http://www.gstatic.com/generate_204` 避免额外 TLS 耗时）
- **分流顺序**：
  1. 广告拦截（`REJECT`）与局域网 / Windows 联网检测直连
  2. AI / Apple / 流媒体 / 社交 / Windows 游戏 / GitHub / 大型平台 / 通用海外域名分流
  3. 中国大陆直连域名（上游 `Loyalsoldier/clash-rules` 每日更新）
  4. 服务裸 IP / ASN 兜底（`rules/ip/` 全部兜底规则，含 `Hoyoverse` 亚服对局网关，均带 `no-resolve`）
  5. `GEOIP,PRIVATE,DIRECT` → `GEOIP,CN,DIRECT` → `MATCH,Proxy`

---

## 二、方式 B：Mihomo 原生规则集（`rules/`）

上游 `AMEKIN/Surge/rules` 会自动按匹配特征分桶转换为三类 Mihomo 原生文本规则，完整清单与组合引用示例见 **[`rules/README.md`](./rules/README.md)**：

| 规则目录 | 上游来源 | Mihomo `behavior` | `format` | 转换特征 |
| :--- | :--- | :--- | :--- | :--- |
| [`rules/domain/`](./rules/domain/) | Surge `DOMAIN-SET` | `domain` | `text` | `.example.com` 自动转为 `+.example.com`，匹配更轻量 |
| [`rules/classical/`](./rules/classical/) | Surge `RULE-SET` | `classical` | `text` | 保留标准域名/通配/IP 规则，自动剔除 Surge 专属语法 |
| [`rules/ip/`](./rules/ip/) | Surge `rules/ip/` | `classical` | `text` | 裸 IP / IPv6 / ASN 兜底，自动确保附带 `no-resolve` |

---

## 三、上游同步机制

```text
AMEKIN/Surge (rules/) ──▶ tools/sync_surge_rules.py ──▶ rules/{domain,classical,ip}/
```

- **定时同步**：GitHub Actions（[`.github/workflows/sync-surge-rules.yml`](./.github/workflows/sync-surge-rules.yml)）每日 **04:00（UTC+8）** 自动检查上游变更，有差异时自动转换并提交。
- **手动触发**：进入仓库 **Actions → Sync Surge Rules to Mihomo → Run workflow** 可随时立即同步。
- **本地运行**：转换脚本 [`tools/sync_surge_rules.py`](./tools/sync_surge_rules.py) 零第三方依赖，可本地直接执行：
  ```bash
  python3 tools/sync_surge_rules.py
  ```

---

## 仓库结构

| 路径 | 说明 |
| :--- | :--- |
| [`override/clash-party.js`](./override/clash-party.js) | Clash Party 通用 JavaScript 覆写脚本 |
| [`rules/`](./rules/README.md) | 自动转换生成的 Mihomo 原生规则集（`domain/`、`classical/`、`ip/`） |
| [`tools/sync_surge_rules.py`](./tools/sync_surge_rules.py) | Surge → Mihomo 规则格式转换脚本（纯 Python 标准库） |
| [`.github/workflows/sync-surge-rules.yml`](./.github/workflows/sync-surge-rules.yml) | 每日自动同步与手动触发 GitHub Actions 工作流 |
