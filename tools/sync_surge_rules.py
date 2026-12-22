#!/usr/bin/env python3
"""Convert AMEKIN/Surge rules into Mihomo-native text rule-providers.

Layout generated under --output (default: <repo>/rules):
  - domain/*.list    -> behavior: domain, format: text    (Surge .foo.com -> Mihomo +.foo.com)
  - classical/*.list -> behavior: classical, format: text (filters unsupported Surge-only rules)
  - ip/*.list        -> behavior: classical, format: text (IP-CIDR / IP-CIDR6 / IP-ASN, no-resolve)
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

SURGE_REPO_URL = "https://github.com/AMEKIN/Surge.git"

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
    # If none of the active lines contain a comma, it is a DOMAIN-SET file.
    return all("," not in l for l in non_empty)


def convert_domain_set(lines: list[str], rel_src: str) -> tuple[list[str], int]:
    """Convert Surge DOMAIN-SET lines (.foo.com / foo.com) to Mihomo domain text format."""
    out = [
        f"# Converted from AMEKIN/Surge/rules/{rel_src} (behavior: domain, format: text)",
    ]
    seen: set[str] = set()
    count = 0

    for raw in lines:
        s = raw.strip()
        if not s:
            if out and out[-1] != "":
                out.append("")
            continue
        if s.startswith("#"):
            out.append(s)
            continue
        if s.startswith(("//", ";")):
            continue

        # Strip inline comment if present
        s = s.split(" //", 1)[0].strip()
        if not s:
            continue

        # Surge DOMAIN-SET: ".example.com" matches apex + subdomains -> Mihomo "+.example.com"
        if s.startswith("."):
            entry = "+" + s
        else:
            entry = s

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
    out = [
        f"# Converted from AMEKIN/Surge/rules/{rel_src} (behavior: classical, format: text)",
    ]
    seen: set[str] = set()
    skipped: list[str] = []
    count = 0

    for raw in lines:
        s = raw.strip()
        if not s:
            if out and out[-1] != "":
                out.append("")
            continue
        if s.startswith("#"):
            out.append(s)
            continue
        if s.startswith(("//", ";")):
            continue

        # Strip inline Surge comments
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
        # Ensure IP/ASN rules in rules/ip/ always preserve no-resolve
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

    # Remove stale .list files no longer present in upstream Surge rules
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
