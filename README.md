# Mihomo / Clash Party 规则与覆写模板

面向 **Clash Party**（Mihomo 内核，适用于 Windows / macOS / Linux）的通用 JavaScript 覆写脚本与 Mihomo 原生分流规则集。  
所有分流规则以 [AMEKIN/Surge](https://github.com/AMEKIN/Surge) 为单一维护源，通过脚本与 GitHub Actions 自动转换为 Mihomo 原生格式并保持同步。

## 目录结构

| 路径 | 说明 |
| --- | --- |
| [`override/clash-party.js`](./override/clash-party.js) | Clash Party 通用 JS 覆写脚本（日常服务 + Windows 游戏分流、图标、DNS 与嗅探配置） |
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

> 脚本会自动读取订阅中的全部节点，不依赖特定机场的策略组名称；也不会覆盖你在 Clash Party 界面中设置的 TUN 模式、监听端口与外部控制器选项。

---

## 覆写脚本包含内容

### 1. 策略组结构
策略组图标直接引用 [AMEKIN/Surge/icons](https://github.com/AMEKIN/Surge/tree/main/icons) 中的 512×512 官方图标：

- **默认总出口**：`Proxy`
- **日常服务**：`AI`、`Abroad`、`Google`、`Telegram`、`Meta`、`Apple`（默认直连）、`Microsoft`（默认直连）
- **流媒体影音**：`YouTube`、`Netflix`、`Bilibili`（默认直连）
- **Windows 游戏与日区内容**：`Steam`（默认直连）、`Epic`（默认直连）、`Game`（覆盖 `Hoyoverse` / `DMM` / `Niconico` / `ForumGame`）
- **节点管理**：`⚡ 自动测速`、`全部节点`（自动过滤剩余流量/到期提示行），以及按订阅实际节点动态生成的地区测速分组（港/日/新/美/台/韩/英，不会产生空分组）

### 2. 分流顺序
1. 广告拦截（`REJECT`）与局域网/Windows 联网检测直连
2. AI / Apple / 流媒体 / 社交 / Windows 游戏 / GitHub / 大型平台 / 通用海外域名分流
3. 中国大陆直连域名（上游 `Loyalsoldier/clash-rules` 每日更新）
4. 服务裸 IP / ASN 兜底（`rules/ip/`，共 9 份，均带 `no-resolve`）
5. `GEOIP,PRIVATE,DIRECT` → `GEOIP,CN,DIRECT` → `MATCH,Proxy`

### 3. 基础内核优化
- 启用 `sniffer`（HTTP / TLS / QUIC 域名嗅探）以配合 Windows TUN 模式。
- 启用 `unified-delay`、`tcp-concurrent` 与 `find-process-mode: strict`。
- DNS 默认使用国内双 DoH（阿里 DNS + DNSPod）与 Fake-IP，内置常见局域网、Windows 联网检测、Steam 下载及 STUN / 游戏联机 `fake-ip-filter`。
- 配置 `geox-url`（含 `GeoLite2-ASN.mmdb`），确保 `rules/ip/` 中的 `IP-ASN` 规则开箱即用。

---

## 规则同步维护

- **自动同步**：GitHub Actions 每日 04:00 (UTC+8) 自动拉取 `AMEKIN/Surge/rules` 转换并提交更新。
- **手动触发**：在 GitHub 仓库的 **Actions → Sync Surge Rules to Mihomo → Run workflow** 中可随时一键同步。
- **本地运行**：
  ```bash
  python3 tools/sync_surge_rules.py
  ```
