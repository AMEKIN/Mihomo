/**
 * Clash Party (Mihomo) 通用 JavaScript 覆写脚本（Windows 日常 + 游戏分流模板）
 * 仓库主页：https://github.com/AMEKIN/Mihomo
 *
 * 使用方式：
 *   在 Clash Party -> 覆写（Override）中导入本脚本并绑定到订阅配置即可生效。
 *   脚本会自动读取当前订阅中的全部节点，重建统一策略组、图标与分流规则，不依赖特定机场分组名。
 */

const MIHOMO_RULE_BASE =
  "https://raw.githubusercontent.com/AMEKIN/Mihomo/refs/heads/main/rules";
const SURGE_ICON_BASE =
  "https://raw.githubusercontent.com/AMEKIN/Surge/refs/heads/main/icons";
const TEST_URL = "https://www.gstatic.com/generate_204";
const RULE_INTERVAL = 86400;

// 设为 false 可在 Clash Party 面板直接展示各地区测速分组
const HIDE_REGION_GROUPS = true;

// 自动过滤订阅中常见的提示类非节点条目（JS 与 Go RE2 双兼容）
const EXCLUDE_NODE_PATTERN =
  "(?i)(剩余|到期|流量|官网|套餐|重置|过期|网址|Traffic|Expire|Reset)";
const EXCLUDE_NODE_JS_REGEX =
  /剩余|到期|流量|官网|套餐|重置|过期|网址|Traffic|Expire|Reset/i;

// 常用地区分组定义（同时提供 JS 正则与 Mihomo Go RE2 安全正则）
const REGION_DEFS = [
  {
    name: "🇭🇰 香港节点",
    jsRegex: /(香港|(?<![a-z])HK(?![a-z])|Hong\s?Kong|🇭🇰)/i,
    re2Filter: "(?i)(香港|(^|[^a-z])HK([^a-z]|$)|Hong ?Kong|🇭🇰)",
  },
  {
    name: "🇯🇵 日本节点",
    jsRegex: /(日本|东京|大阪|(?<![a-z])JP(?![a-z])|Japan|Tokyo|Osaka|🇯🇵)/i,
    re2Filter: "(?i)(日本|东京|大阪|(^|[^a-z])JP([^a-z]|$)|Japan|Tokyo|Osaka|🇯🇵)",
  },
  {
    name: "🇸🇬 新加坡节点",
    jsRegex: /(新加坡|狮城|(?<![a-z])SG(?![a-z])|Singapore|🇸🇬)/i,
    re2Filter: "(?i)(新加坡|狮城|(^|[^a-z])SG([^a-z]|$)|Singapore|🇸🇬)",
  },
  {
    name: "🇺🇸 美国节点",
    jsRegex:
      /(美国|(?<![a-z])USA?(?![a-z])|United\s?States|America|Los\s?Angeles|San\s?Jose|Seattle|Silicon|🇺🇸)/i,
    re2Filter:
      "(?i)(美国|(^|[^a-z])USA?([^a-z]|$)|United ?States|America|Los ?Angeles|San ?Jose|Seattle|Silicon|🇺🇸)",
  },
  {
    name: "🇨🇳 台湾节点",
    jsRegex: /(台湾|台灣|台北|(?<![a-z])TW(?![a-z])|Taiwan|Taipei|🇹🇼)/i,
    re2Filter: "(?i)(台湾|台灣|台北|(^|[^a-z])TW([^a-z]|$)|Taiwan|Taipei|🇹🇼)",
  },
  {
    name: "🇰🇷 韩国节点",
    jsRegex: /(韩国|韓國|首尔|(?<![a-z])KR(?![a-z])|Korea|Seoul|🇰🇷)/i,
    re2Filter: "(?i)(韩国|韓國|首尔|(^|[^a-z])KR([^a-z]|$)|Korea|Seoul|🇰🇷)",
  },
  {
    name: "🇬🇧 英国节点",
    jsRegex:
      /(英国|英國|伦敦|(?<![a-z])UK(?![a-z])|United\s?Kingdom|Britain|London|🇬🇧)/i,
    re2Filter:
      "(?i)(英国|英國|伦敦|(^|[^a-z])UK([^a-z]|$)|United ?Kingdom|Britain|London|🇬🇧)",
  },
];

function iconUrl(filename) {
  return `${SURGE_ICON_BASE}/${filename}`;
}

function makeProvider(subdir, filename, behavior) {
  return {
    type: "http",
    behavior,
    format: "text",
    url: `${MIHOMO_RULE_BASE}/${subdir}/${filename}`,
    path: `./ruleset/amekin/${subdir}/${filename}`,
    interval: RULE_INTERVAL,
  };
}

function buildRuleProviders() {
  return {
    // 广告拦截
    REJECT: makeProvider("classical", "REJECT.list", "classical"),

    // 日常核心服务（DOMAIN-SET -> Mihomo domain）
    Youtube: makeProvider("domain", "Youtube.list", "domain"),
    Microsoft: makeProvider("domain", "Microsoft.list", "domain"),
    Google: makeProvider("domain", "Google.list", "domain"),
    Amazon: makeProvider("domain", "Amazon.list", "domain"),

    // 日常服务（classical）
    AI: makeProvider("classical", "AI.list", "classical"),
    Apple: makeProvider("classical", "Apple.list", "classical"),
    Netflix: makeProvider("classical", "Netflix.list", "classical"),
    Bilibili: makeProvider("classical", "Bilibili.list", "classical"),
    Twitch: makeProvider("classical", "Twitch.list", "classical"),
    Telegram: makeProvider("classical", "Telegram.list", "classical"),
    Discord: makeProvider("classical", "Discord.list", "classical"),
    X: makeProvider("classical", "X.list", "classical"),
    Meta: makeProvider("classical", "Meta.list", "classical"),
    Reddit: makeProvider("classical", "Reddit.list", "classical"),
    Pixiv: makeProvider("classical", "Pixiv.list", "classical"),
    Github: makeProvider("classical", "Github.list", "classical"),
    Cloudflare: makeProvider("classical", "Cloudflare.list", "classical"),
    Abroad: makeProvider("classical", "Abroad.list", "classical"),

    // Windows 游戏与日区内容（classical）
    Steam: makeProvider("classical", "Steam.list", "classical"),
    Epic: makeProvider("classical", "Epic.list", "classical"),
    Hoyoverse: makeProvider("classical", "Hoyoverse.list", "classical"),
    Niconico: makeProvider("classical", "Niconico.list", "classical"),
    DMM: makeProvider("classical", "DMM.list", "classical"),
    ForumGame: makeProvider("classical", "ForumGame.list", "classical"),

    // 中国大陆直连域名（上游每日更新）
    ChinaDirect: {
      type: "http",
      behavior: "domain",
      format: "yaml",
      url: "https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/direct.txt",
      path: "./ruleset/amekin/upstream/direct.yaml",
      interval: RULE_INTERVAL,
    },

    // 服务裸 IP / ASN 兜底（含 no-resolve）
    "IP-Apple": makeProvider("ip", "Apple.list", "classical"),
    "IP-Telegram": makeProvider("ip", "Telegram.list", "classical"),
    "IP-Netflix": makeProvider("ip", "Netflix.list", "classical"),
    "IP-Bilibili": makeProvider("ip", "Bilibili.list", "classical"),
    "IP-Twitch": makeProvider("ip", "Twitch.list", "classical"),
    "IP-X": makeProvider("ip", "X.list", "classical"),
    "IP-Meta": makeProvider("ip", "Meta.list", "classical"),
    "IP-Steam": makeProvider("ip", "Steam.list", "classical"),
    "IP-Cloudflare": makeProvider("ip", "Cloudflare.list", "classical"),
  };
}

function buildRules(availableGroups) {
  const forumGameTarget = availableGroups.has("🇨🇳 台湾节点")
    ? "🇨🇳 台湾节点"
    : "Game";

  return [
    // 广告与无用请求拦截
    "RULE-SET,REJECT,REJECT",

    // 本地与局域网直连（不触发 DNS 解析）
    "DOMAIN-SUFFIX,local,DIRECT",
    "DOMAIN-SUFFIX,lan,DIRECT",
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,169.254.0.0/16,DIRECT,no-resolve",

    // 基础直连保障（Windows 联网检测 / 时间同步 / DeepSeek）
    "DOMAIN-SUFFIX,msftconnecttest.com,DIRECT",
    "DOMAIN-SUFFIX,msftncsi.com,DIRECT",
    "DOMAIN,time.windows.com,DIRECT",
    "DOMAIN-SUFFIX,time.apple.com,DIRECT",
    "DOMAIN-SUFFIX,deepseek.com,DIRECT",

    // AI 服务
    "RULE-SET,AI,AI",

    // Apple 服务
    "RULE-SET,Apple,Apple",

    // 流媒体影音
    "RULE-SET,Netflix,Netflix",
    "RULE-SET,Youtube,YouTube",
    "RULE-SET,Bilibili,Bilibili",
    "RULE-SET,Twitch,Abroad",

    // 社交与通信
    "RULE-SET,Telegram,Telegram",
    "RULE-SET,Discord,Abroad",
    "RULE-SET,X,Abroad",
    "RULE-SET,Meta,Meta",
    "RULE-SET,Reddit,Abroad",
    "RULE-SET,Pixiv,Abroad",

    // Windows 游戏平台与日区内容
    "RULE-SET,Steam,Steam",
    "RULE-SET,Epic,Epic",
    "RULE-SET,Hoyoverse,Game",
    "RULE-SET,Niconico,Game",
    "RULE-SET,DMM,Game",
    `RULE-SET,ForumGame,${forumGameTarget}`,

    // GitHub 与大型平台
    "RULE-SET,Github,Abroad",
    "RULE-SET,Microsoft,Microsoft",
    "RULE-SET,Google,Google",
    "RULE-SET,Amazon,DIRECT",

    // 基础设施与通用海外
    "RULE-SET,Cloudflare,Abroad",
    "RULE-SET,Abroad,Abroad",

    // 中国大陆域名直连
    "RULE-SET,ChinaDirect,DIRECT",

    // 裸 IP / ASN 兜底（位于域名规则之后，避免提前触发 DNS）
    "RULE-SET,IP-Apple,Apple",
    "RULE-SET,IP-Telegram,Telegram",
    "RULE-SET,IP-Netflix,Netflix",
    "RULE-SET,IP-Bilibili,Bilibili",
    "RULE-SET,IP-Twitch,Abroad",
    "RULE-SET,IP-X,Abroad",
    "RULE-SET,IP-Meta,Meta",
    "RULE-SET,IP-Steam,Steam",
    "RULE-SET,IP-Cloudflare,Abroad",

    // 最终兜底
    "GEOIP,PRIVATE,DIRECT,no-resolve",
    "GEOIP,CN,DIRECT",
    "MATCH,Proxy",
  ];
}

function buildProxyGroups(config) {
  const inlineProxies = Array.isArray(config.proxies)
    ? config.proxies.map((p) => p && p.name).filter(Boolean)
    : [];
  const hasProxyProviders =
    config["proxy-providers"] &&
    Object.keys(config["proxy-providers"]).length > 0;

  let validInlineNames = inlineProxies.filter(
    (name) => !EXCLUDE_NODE_JS_REGEX.test(name)
  );
  if (validInlineNames.length === 0 && inlineProxies.length > 0) {
    validInlineNames = inlineProxies;
  }

  const useProviderDynamicMode = hasProxyProviders;
  const regionGroups = [];
  const availableRegionNames = [];

  for (const region of REGION_DEFS) {
    if (useProviderDynamicMode) {
      regionGroups.push({
        name: region.name,
        type: "url-test",
        "include-all": true,
        filter: region.re2Filter,
        "exclude-filter": EXCLUDE_NODE_PATTERN,
        url: TEST_URL,
        interval: 300,
        tolerance: 80,
        lazy: true,
        hidden: HIDE_REGION_GROUPS,
      });
      availableRegionNames.push(region.name);
    } else {
      const matched = validInlineNames.filter((n) => region.jsRegex.test(n));
      if (matched.length > 0) {
        regionGroups.push({
          name: region.name,
          type: "url-test",
          proxies: matched,
          url: TEST_URL,
          interval: 300,
          tolerance: 80,
          lazy: true,
          hidden: HIDE_REGION_GROUPS,
        });
        availableRegionNames.push(region.name);
      }
    }
  }

  const availableSet = new Set(availableRegionNames);
  const pick = (...candidates) => {
    const out = [];
    for (const item of candidates) {
      if (
        item === "DIRECT" ||
        item === "REJECT" ||
        item === "⚡ 自动测速" ||
        item === "全部节点" ||
        availableSet.has(item)
      ) {
        if (!out.includes(item)) out.push(item);
      }
    }
    return out;
  };

  const autoTestGroup = useProviderDynamicMode
    ? {
        name: "⚡ 自动测速",
        type: "url-test",
        "include-all": true,
        "exclude-filter": EXCLUDE_NODE_PATTERN,
        url: TEST_URL,
        interval: 300,
        tolerance: 80,
        lazy: true,
        icon: iconUrl("Surge5.png"),
      }
    : {
        name: "⚡ 自动测速",
        type: "url-test",
        proxies: validInlineNames,
        url: TEST_URL,
        interval: 300,
        tolerance: 80,
        lazy: true,
        icon: iconUrl("Surge5.png"),
      };

  const allNodesGroup = useProviderDynamicMode
    ? {
        name: "全部节点",
        type: "select",
        "include-all": true,
        "exclude-filter": EXCLUDE_NODE_PATTERN,
        icon: iconUrl("Termius.png"),
      }
    : {
        name: "全部节点",
        type: "select",
        proxies: validInlineNames,
        icon: iconUrl("Termius.png"),
      };

  const serviceGroups = [
    // 默认总出口
    {
      name: "Proxy",
      type: "select",
      proxies: pick(
        "⚡ 自动测速",
        "🇭🇰 香港节点",
        "🇯🇵 日本节点",
        "🇸🇬 新加坡节点",
        "🇺🇸 美国节点",
        "🇨🇳 台湾节点",
        "🇰🇷 韩国节点",
        "🇬🇧 英国节点",
        "全部节点",
        "DIRECT"
      ),
      icon: iconUrl("Surge5.png"),
    },

    // 日常服务
    {
      name: "AI",
      type: "select",
      proxies: pick(
        "🇺🇸 美国节点",
        "🇯🇵 日本节点",
        "🇸🇬 新加坡节点",
        "🇨🇳 台湾节点",
        "🇬🇧 英国节点",
        "全部节点"
      ),
      icon: iconUrl("GoogleGemini.png"),
    },
    {
      name: "Abroad",
      type: "select",
      proxies: pick(
        "⚡ 自动测速",
        "🇭🇰 香港节点",
        "🇯🇵 日本节点",
        "🇸🇬 新加坡节点",
        "🇺🇸 美国节点",
        "🇨🇳 台湾节点",
        "全部节点"
      ),
      icon: iconUrl("X.png"),
    },
    {
      name: "Google",
      type: "select",
      proxies: pick(
        "🇭🇰 香港节点",
        "🇯🇵 日本节点",
        "🇸🇬 新加坡节点",
        "🇺🇸 美国节点",
        "🇨🇳 台湾节点",
        "⚡ 自动测速",
        "全部节点"
      ),
      icon: iconUrl("Google.png"),
    },
    {
      name: "Telegram",
      type: "select",
      proxies: pick(
        "🇸🇬 新加坡节点",
        "🇭🇰 香港节点",
        "🇯🇵 日本节点",
        "🇨🇳 台湾节点",
        "🇺🇸 美国节点",
        "全部节点"
      ),
      icon: iconUrl("TelegramMessenger.png"),
    },
    {
      name: "Meta",
      type: "select",
      proxies: pick(
        "🇭🇰 香港节点",
        "🇯🇵 日本节点",
        "🇸🇬 新加坡节点",
        "🇺🇸 美国节点",
        "🇨🇳 台湾节点",
        "全部节点"
      ),
      icon: iconUrl("MetaHorizon.png"),
    },
    {
      name: "Apple",
      type: "select",
      proxies: pick(
        "DIRECT",
        "🇭🇰 香港节点",
        "🇯🇵 日本节点",
        "🇸🇬 新加坡节点",
        "🇺🇸 美国节点",
        "全部节点"
      ),
      icon: iconUrl("AppleCare.png"),
    },
    {
      name: "Microsoft",
      type: "select",
      proxies: pick(
        "DIRECT",
        "🇭🇰 香港节点",
        "🇯🇵 日本节点",
        "🇸🇬 新加坡节点",
        "🇺🇸 美国节点",
        "全部节点"
      ),
      icon: iconUrl("Windows.png"),
    },

    // 流媒体影音
    {
      name: "YouTube",
      type: "select",
      proxies: pick(
        "🇭🇰 香港节点",
        "🇯🇵 日本节点",
        "🇸🇬 新加坡节点",
        "🇨🇳 台湾节点",
        "🇺🇸 美国节点",
        "⚡ 自动测速",
        "全部节点"
      ),
      icon: iconUrl("YouTube.png"),
    },
    {
      name: "Netflix",
      type: "select",
      proxies: pick(
        "🇭🇰 香港节点",
        "🇯🇵 日本节点",
        "🇸🇬 新加坡节点",
        "🇨🇳 台湾节点",
        "🇺🇸 美国节点",
        "全部节点"
      ),
      icon: iconUrl("Netflix.png"),
    },
    {
      name: "Bilibili",
      type: "select",
      proxies: pick("DIRECT", "🇭🇰 香港节点", "🇨🇳 台湾节点", "全部节点"),
      icon: iconUrl("bilibili.png"),
    },

    // Windows 游戏平台与日区内容
    {
      name: "Steam",
      type: "select",
      proxies: pick(
        "DIRECT",
        "🇭🇰 香港节点",
        "🇯🇵 日本节点",
        "🇸🇬 新加坡节点",
        "🇺🇸 美国节点",
        "🇨🇳 台湾节点",
        "全部节点"
      ),
      icon: iconUrl("SteamMobile.png"),
    },
    {
      name: "Epic",
      type: "select",
      proxies: pick(
        "DIRECT",
        "🇭🇰 香港节点",
        "🇯🇵 日本节点",
        "🇸🇬 新加坡节点",
        "🇺🇸 美国节点",
        "🇨🇳 台湾节点",
        "全部节点"
      ),
      icon: iconUrl("EpicGames.png"),
    },
    {
      name: "Game",
      type: "select",
      proxies: pick(
        "🇯🇵 日本节点",
        "🇭🇰 香港节点",
        "🇨🇳 台湾节点",
        "🇸🇬 新加坡节点",
        "🇺🇸 美国节点",
        "🇰🇷 韩国节点",
        "全部节点",
        "DIRECT"
      ),
      icon: iconUrl("DMM.png"),
    },

    // 节点管理
    autoTestGroup,
    allNodesGroup,
    ...regionGroups,
  ];

  return { groups: serviceGroups, availableRegionSet: availableSet };
}

function main(config) {
  if (!config || typeof config !== "object") {
    return config;
  }

  const hasInlineProxies =
    Array.isArray(config.proxies) && config.proxies.length > 0;
  const hasProxyProviders =
    config["proxy-providers"] &&
    Object.keys(config["proxy-providers"]).length > 0;

  if (!hasInlineProxies && !hasProxyProviders) {
    return config;
  }

  // 基础性能与进程识别（不覆盖 Clash Party GUI 管理的 tun / 端口 / 控制器字段）
  config["unified-delay"] = true;
  config["tcp-concurrent"] = true;
  config["find-process-mode"] = "strict";

  // Geo 数据库（确保 GEOIP 与 rules/ip/ 中的 IP-ASN 正常工作）
  config["geodata-mode"] = true;
  config["geo-auto-update"] = true;
  config["geo-update-interval"] = 24;
  config["geox-url"] = {
    geoip:
      "https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geoip-lite.dat",
    geosite:
      "https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geosite.dat",
    mmdb:
      "https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/country-lite.mmdb",
    asn:
      "https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/GeoLite2-ASN.mmdb",
    ...(config["geox-url"] || {}),
  };

  // 域名嗅探（Windows TUN 模式下恢复真实域名）
  config.sniffer = {
    enable: true,
    "parse-pure-ip": true,
    sniff: {
      HTTP: {
        ports: [80, "8080-8880"],
        "override-destination": true,
      },
      TLS: {
        ports: [443, 8443],
      },
      QUIC: {
        ports: [443, 8443],
      },
    },
    "skip-domain": ["Mijia Cloud", "+.push.apple.com"],
  };

  // DNS（国内双 DoH + Fake-IP，保留 Clash Party 已有 listen 配置）
  const prevDns = config.dns || {};
  config.dns = {
    ...prevDns,
    enable: true,
    ipv6: false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "default-nameserver": ["223.5.5.5", "119.29.29.29"],
    "proxy-server-nameserver": [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query",
    ],
    nameserver: [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query",
    ],
    "fake-ip-filter": [
      "*.lan",
      "*.local",
      "+.msftconnecttest.com",
      "+.msftncsi.com",
      "time.windows.com",
      "time.apple.com",
      "localhost.ptlogin2.qq.com",
      "+.steamcontent.com",
      "+.srv.nintendo.net",
      "+.stun.playstation.net",
      "xbox.*.microsoft.com",
      "+.xboxlive.com",
      "+.battle.net",
      "+.battlenet.com",
      "+.turn.twilio.com",
      "+.stun.twilio.com",
      "stun.*",
    ],
  };

  const { groups, availableRegionSet } = buildProxyGroups(config);
  config["proxy-groups"] = groups;
  config["rule-providers"] = buildRuleProviders();
  config.rules = buildRules(availableRegionSet);

  return config;
}
