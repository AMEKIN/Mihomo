# Rules（Mihomo 原生适配规则集）

本目录下的规则由 [`tools/sync_surge_rules.py`](../tools/sync_surge_rules.py) 自动从 [AMEKIN/Surge](https://github.com/AMEKIN/Surge) 转换同步而来，通过 GitHub Actions 每日定时更新（也支持在 Actions 页面手动触发），并自动保留上游统一排版（方案 A 文件头、子模块与排序规范）。

## 目录与 `rule-providers` 格式对应

| 目录 | 规则来源 | Mihomo `behavior` | Mihomo `format` | 转换说明 |
| --- | --- | --- | --- | --- |
| `rules/domain/` | Surge `DOMAIN-SET`（`Amazon` / `Google` / `Microsoft` / `Youtube` / `ChinaDomainSet`） | `domain` | `text` | 将 Surge 前缀 `.example.com` 自动转换为 Mihomo `+.example.com`（同时匹配根域名与子域名） |
| `rules/classical/` | Surge `RULE-SET`（`AI` / `Apple` / `Telegram` / `Steam` / `Epic` / `Hoyoverse` 等） | `classical` | `text` | 保留标准域名与 IP 规则，自动过滤 Mihomo 不支持的 Surge 专属条目（如 `USER-AGENT`） |
| `rules/ip/` | Surge `rules/ip/`（10 份裸 IP / ASN 兜底规则） | `classical` | `text` | 保留 `IP-CIDR`、`IP-CIDR6`、`IP-ASN` 并确保附带 `no-resolve` |

## 单独引用示例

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
```
