#!/usr/bin/env python3
# SPDX-License-Identifier: LicenseRef-MITNC-1.1
# Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
"""Convert AMEKIN/Surge rules into Mihomo-native text rule-providers.

Layout generated under --output (default: <repo>/rules):
  - domain/*.list    -> behavior: domain, format: text    (Surge .foo.com -> Mihomo +.foo.com)
  - classical/*.list -> behavior: classical, format: text (filters unsupported Surge-only rules)
  - ip/*.list        -> behavior: classical, format: text (IP-CIDR / IP-CIDR6 / IP-ASN, no-resolve)

Preserves the upstream Scheme A header/section structure while rewriting metadata
lines (# 来源 / # 类型 / # 关联) for Mihomo's directory layout.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

SURGE_REPO_URL = "https://github.com/AMEKIN/Surge.git"
SCHEME_A_BANNER = "# =============================="

MIHOMO_CLASSICAL_TYPES = {
    "DOMAIN",
    "DOMAIN-SUFFIX",
    "DOMAIN-KEYWORD",
    "DOMAIN-WILDCARD",
    "DOMAIN-REGEX",
    "IP-CIDR",
    "IP-CIDR6",
    "IP-ASN",
    "GEOIP",
    "PROCESS-NAME",
    "SRC-IP-CIDR",
    "DST-PORT",
    "SRC-PORT",
}

SURGE_TO_MIHOMO_TYPE_MAP = {
    "DEST-PORT": "DST-PORT",
}

IP_RULE_TYPES = {"IP-CIDR", "IP-CIDR6", "IP-ASN"}


def is_surge_domain_set(lines: list[str]) -> bool:
    """Detect whether a Surge .list file is DOMAIN-SET format (no RULE-TYPE, prefix)."""
    non_empty = [
        l.strip()
        for l in lines
        if l.strip() and not l.strip().startswith(("#", "//", ";"))
    ]
    if not non_empty:
        return False
    return all("," not in l for l in non_empty)


def has_scheme_a_header(lines: list[str]) -> bool:
    return (
        len(lines) >= 3
        and lines[0].strip() == SCHEME_A_BANNER
        and lines[1].strip().startswith("# ")
        and lines[2].strip() == SCHEME_A_BANNER
    )


def transform_header(
    lines: list[str], rel_src: str, bucket: str
) -> tuple[list[str], list[str]]:
    """Rewrite upstream Scheme A metadata block for Mihomo, returning (header_out, body_lines)."""
    type_label = {
        "domain": "Mihomo domain (text)",
        "classical": "Mihomo classical (text)",
        "ip": "Mihomo classical (IP/ASN)",
    }[bucket]

    if not has_scheme_a_header(lines):
        behavior = "domain" if bucket == "domain" else "classical"
        return [
            f"# Converted from AMEKIN/Surge/rules/{rel_src} (behavior: {behavior}, format: text)"
        ], lines

    # Collect header block up to first blank line or first section/rule line
    header_end = 3
    while header_end < len(lines):
        s = lines[header_end].strip()
        if not s or s.startswith("# --- ") or not s.startswith("#"):
            break
        header_end += 1

    out = [
        lines[0].rstrip(),
        lines[1].rstrip(),
        lines[2].rstrip(),
        f"# 来源: AMEKIN/Surge/rules/{rel_src}",
    ]
    saw_type = False
    for raw in lines[3:header_end]:
        s = raw.rstrip()
        if s.startswith("# 类型:"):
            out.append(f"# 类型: {type_label}")
            saw_type = True
        elif s.startswith("# 关联:"):
            target = s.split(":", 1)[1].strip()
            if bucket == "ip":
                out.append(f"# 关联: ../classical/{target}")
            elif target.startswith("ip/"):
                out.append(f"# 关联: ../{target}")
            else:
                out.append(s)
        else:
            out.append(s)
    if not saw_type:
        out.insert(4, f"# 类型: {type_label}")

    return out, lines[header_end:]


def convert_domain_set(lines: list[str], rel_src: str) -> tuple[list[str], int]:
    """Convert Surge DOMAIN-SET lines (.foo.com / foo.com) to Mihomo domain text format."""
    out, body = transform_header(lines, rel_src, bucket="domain")
    seen: set[str] = set()
    count = 0

    for raw in body:
        s = raw.strip()
        if not s:
            if out and out[-1] != "":
                out.append("")
            continue
        if s.startswith("#"):
            out.append(raw.rstrip())
            continue
        if s.startswith(("//", ";")):
            continue

        s = s.split(" //", 1)[0].strip()
        if not s:
            continue

        # Surge DOMAIN-SET: ".example.com" matches apex + subdomains -> Mihomo "+.example.com"
        entry = ("+" + s) if s.startswith(".") else s

        key = entry.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(entry)
        count += 1

    while out and out[-1] == "":
        out.pop()
    return out, count


def convert_classical(
    lines: list[str], rel_src: str, is_ip_file: bool = False
) -> tuple[list[str], int, list[str]]:
    """Convert Surge RULE-SET lines to Mihomo classical text format."""
    bucket = "ip" if is_ip_file else "classical"
    out, body = transform_header(lines, rel_src, bucket=bucket)
    seen: set[str] = set()
    skipped: list[str] = []
    count = 0

    for raw in body:
        s = raw.strip()
        if not s:
            if out and out[-1] != "":
                out.append("")
            continue
        if s.startswith("#"):
            out.append(raw.rstrip())
            continue
        if s.startswith(("//", ";")):
            continue

        s = s.split(" //", 1)[0].strip()
        if "," not in s:
            skipped.append(s)
            continue

        parts = [p.strip() for p in s.split(",")]
        rule_type = parts[0].upper()
        rule_type = SURGE_TO_MIHOMO_TYPE_MAP.get(rule_type, rule_type)

        if rule_type not in MIHOMO_CLASSICAL_TYPES:
            skipped.append(s)
            continue

        if is_ip_file and rule_type not in IP_RULE_TYPES:
            skipped.append(s)
            continue

        parts[0] = rule_type
        if is_ip_file and "no-resolve" not in [p.lower() for p in parts[2:]]:
            parts.append("no-resolve")

        entry = ",".join(parts)
        key = entry.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(entry)
        count += 1

    while out and out[-1] == "":
        out.pop()
    return out, count, skipped


def sync_rules(source_dir: Path, output_dir: Path) -> None:
    if not source_dir.is_dir():
        raise FileNotFoundError(f"Source rules directory not found: {source_dir}")

    buckets = {
        "domain": output_dir / "domain",
        "classical": output_dir / "classical",
        "ip": output_dir / "ip",
    }
    for d in buckets.values():
        d.mkdir(parents=True, exist_ok=True)

    written: set[Path] = set()
    stats = {"domain": 0, "classical": 0, "ip": 0}
    all_skipped: list[tuple[str, str]] = []

    for src_path in sorted(source_dir.rglob("*.list")):
        rel = src_path.relative_to(source_dir)
        rel_posix = rel.as_posix()
        lines = src_path.read_text(encoding="utf-8-sig").splitlines()

        if len(rel.parts) == 2 and rel.parts[0] == "ip":
            out_lines, count, skipped = convert_classical(
                lines, rel_posix, is_ip_file=True
            )
            dst_path = buckets["ip"] / rel.name
            stats["ip"] += 1
            for item in skipped:
                all_skipped.append((rel_posix, item))
        elif len(rel.parts) == 1 and is_surge_domain_set(lines):
            out_lines, count = convert_domain_set(lines, rel_posix)
            dst_path = buckets["domain"] / rel.name
            stats["domain"] += 1
        elif len(rel.parts) == 1:
            out_lines, count, skipped = convert_classical(
                lines, rel_posix, is_ip_file=False
            )
            dst_path = buckets["classical"] / rel.name
            stats["classical"] += 1
            for item in skipped:
                all_skipped.append((rel_posix, item))
        else:
            continue

        if count == 0:
            continue

        dst_path.write_text("\n".join(out_lines) + "\n", encoding="utf-8")
        written.add(dst_path.resolve())

    removed = 0
    for d in buckets.values():
        for existing in sorted(d.glob("*.list")):
            if existing.resolve() not in written:
                existing.unlink()
                removed += 1

    print(
        f"Sync complete: domain={stats['domain']}, classical={stats['classical']}, "
        f"ip={stats['ip']} (removed stale={removed})"
    )
    if all_skipped:
        print(f"Filtered unsupported Surge-only rules ({len(all_skipped)}):")
        for rel_posix, item in all_skipped:
            print(f"  - {rel_posix}: {item}")


def main() -> int:
    repo_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(
        description="Sync and convert AMEKIN/Surge rules for Mihomo."
    )
    parser.add_argument(
        "--source",
        type=Path,
        default=None,
        help="Path to Surge rules/ directory (if omitted, clones AMEKIN/Surge automatically).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=repo_root / "rules",
        help="Output Mihomo rules/ directory.",
    )
    args = parser.parse_args()

    if args.source is not None:
        sync_rules(args.source, args.output)
        return 0

    with tempfile.TemporaryDirectory(prefix="surge-rules-") as tmp:
        clone_dir = Path(tmp) / "Surge"
        subprocess.run(
            ["git", "clone", "--depth=1", SURGE_REPO_URL, str(clone_dir)],
            check=True,
        )
        sync_rules(clone_dir / "rules", args.output)
    return 0


if __name__ == "__main__":
    sys.exit(main())
