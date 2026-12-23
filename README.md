# Mihomo / Clash Party 规则与覆写模板

面向 **Clash Party**（Mihomo 内核，适用于 Windows / macOS / Linux）的通用 JavaScript 覆写脚本与 Mihomo 原生分流规则集。  
所有分流规则以 [AMEKIN/Surge](https://github.com/AMEKIN/Surge) 为单一维护源，通过脚本与 GitHub Actions 自动转换为 Mihomo 原生格式并保持同步。

## 目录结构

| 路径 | 说明 |
| --- | --- |
| [`override/clash-party.js`](./override/clash-party.js) | Clash Party 通用 JS 覆写脚本（日常服务 + Windows 游戏分流、图标与地区测速分组） |
| [`rules/`](./rules/README.md) | 自动转换生成的 Mihomo 原生规则集（按 `domain/`、`classical/`、`ip/` 分类） |
| [`tools/sync_surge_rules.py`](./tools/sync_surge_rules.py) | Surge → Mihomo 规则转换同步脚本（零第三方依赖） |
| [`.github/workflows/sync-surge-rules.yml`](./.github/workflows/sync-surge-rules.yml) | 每日自动同步 + 手动触发 GitHub Actions 工作流 |

---

## Clash Party 使用方式

1. 打开 **Clash Party** → 左侧进入 **覆写（Override）** 页面。
2. 点击 **从 URL 导入**（或新建 JavaScript 覆写并粘贴文件内容），填入 Raw 链接：
   ```text
   https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/override/clash-party.js
   ```
3. 在 **订阅管理** 中编辑你的机场订阅，将刚导入的覆写脚本勾选绑定到该订阅（或在全局覆写中启用），保存并重载内核即可。

> 脚本仅接管 `proxy-groups`、`rule-providers` 与 `rules`（并在缺失时补齐 ASN 数据库地址），**不覆写**你在 Clash Party 界面或订阅中的 DNS、嗅探、TUN 模式、端口及 `unified-delay` 等底层网络设置，完整保留原生连接与测速表现。

---

## 覆写脚本包含内容

### 1. 策略组结构
策略组图标直接引用 [AMEKIN/Surge/icons](https://github.com/AMEKIN/Surge/tree/main/icons) 中的 512×512 官方图标：

- **默认总出口**：`Proxy`
- **日常服务**：`AI`、`Abroad`、`Google`、`Telegram`、`Meta`、`Apple`（默认直连）、`Microsoft`（默认直连）
- **流媒体影音**：`YouTube`、`Netflix`、`Bilibili`（默认直连）
- **Windows 游戏与日区内容**：`Steam`（默认直连）、`Epic`（默认直连）、`Game`（覆盖 `Hoyoverse` / `DMM` / `Niconico` / `ForumGame`）
- **节点管理与地区测速**：`⚡ 自动测速`、`全部节点`（自动过滤剩余流量/到期提示行），以及放置在面板末尾的各国家/地区测速分组（港/日/新/美/台/韩/英，按订阅实际节点动态生成，方便直观对比不同地区延迟）

### 2. 分流顺序
1. 广告拦截（`REJECT`）与局域网/Windows 联网检测直连
2. AI / Apple / 流媒体 / 社交 / Windows 游戏 / GitHub / 大型平台 / 通用海外域名分流
3. 中国大陆直连域名（上游 `Loyalsoldier/clash-rules` 每日更新）
4. 服务裸 IP / ASN 兜底（`rules/ip/`，共 10 份，含 `Hoyoverse` 亚服对局网关，均带 `no-resolve`）
5. `GEOIP,PRIVATE,DIRECT` → `GEOIP,CN,DIRECT` → `MATCH,Proxy`

### 3. 轻量覆写原则
- 仅覆写策略组、规则集与分流规则，不改动 DNS / DoH、Sniffer、TUN 与内核测速参数，避免与 Clash Party 界面设置冲突或影响测速延迟。
- 测速默认采用 `http://www.gstatic.com/generate_204`（纯 HTTP，避免测速时额外的 TLS 握手耗时）。
- 仅在订阅未配置 `geox-url.asn` 时补齐 `GeoLite2-ASN.mmdb`，确保 `rules/ip/` 中的 `IP-ASN` 规则正常生效。

---

## 规则同步维护

- **自动同步**：GitHub Actions 每日 04:00 (UTC+8) 自动拉取 `AMEKIN/Surge/rules` 转换并提交更新。
- **手动触发**：在 GitHub 仓库的 **Actions → Sync Surge Rules to Mihomo → Run workflow** 中可随时一键同步。
- **本地运行**：
  ```bash
  python3 tools/sync_surge_rules.py
  ```
