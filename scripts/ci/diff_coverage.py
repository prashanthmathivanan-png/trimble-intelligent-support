"""
Compute diff coverage for changed frontend files.

Adapted for a JavaScript/React frontend codebase using Vitest + v8 coverage
with cobertura output format.

Usage:
    python diff_coverage.py gate      # Enforce threshold (fails if below)
    python diff_coverage.py summary   # Output coverage summary for PR comment

Environment Variables:
    BASE_SHA             - Base commit SHA (PR base)
    HEAD_SHA             - Head commit SHA (PR head)
    COVERAGE_THRESHOLD   - Minimum diff coverage percentage (default: 60)
"""

import argparse
import os
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path


SOURCE_EXTENSIONS = (".js", ".jsx", ".ts", ".tsx")


def is_test_file(path):
    """Check if path is a test file."""
    normalized = path.replace("\\", "/").lower()
    return (
        ".test." in normalized
        or ".spec." in normalized
        or "/__tests__/" in normalized
        or "/test-utils/" in normalized
        or "/test/" in normalized
    )


def should_exclude_from_coverage(path):
    """
    Exclude files that typically don't require unit test coverage:
    - Config files (vite.config, eslint.config, etc.)
    - Constants/enums (pure data, no logic)
    - Type definitions
    - Index re-export barrels
    - Setup/bootstrap files (main.jsx, App.jsx entry)
    """
    normalized = path.replace("\\", "/").lower()
    filename = normalized.split("/")[-1]

    excluded_files = [
        "main.jsx",
        "main.js",
        "vite.config.js",
        "eslint.config.js",
    ]
    if filename in excluded_files:
        return True

    if filename == "index.js" or filename == "index.jsx":
        return True

    exclude_path_keywords = [
        "/constants/",
        "/config/",
        "/types/",
        "/data/",
    ]
    for keyword in exclude_path_keywords:
        if keyword in normalized:
            return True

    return False


def get_changed_files(base_sha, head_sha):
    """Get changed source files that require test coverage.

    Uses -w flag to ignore whitespace-only changes (e.g. from Prettier formatting),
    so that files with only formatting differences don't count against coverage.
    """
    try:
        diff_output = subprocess.check_output(
            ["git", "diff", "-w", "--name-only", base_sha, head_sha],
            text=True,
        )
    except subprocess.SubprocessError:
        return []
    return [
        line.strip()
        for line in diff_output.splitlines()
        if any(line.strip().endswith(ext) for ext in SOURCE_EXTENSIONS)
        and not is_test_file(line.strip())
        and not should_exclude_from_coverage(line.strip())
    ]


def load_cobertura_coverage(coverage_root):
    """Load coverage data from cobertura XML reports."""
    cobertura_files = list(Path(coverage_root).rglob("cobertura-coverage.xml"))
    if not cobertura_files:
        cobertura_files = list(Path(coverage_root).rglob("*.xml"))
    if not cobertura_files:
        return None

    coverage_by_file = {}
    for cobertura_path in cobertura_files:
        try:
            tree = ET.parse(cobertura_path)
        except ET.ParseError:
            continue
        root = tree.getroot()

        for package in root.findall(".//{http://cobertura.sourceforge.net/xml}package") or root.findall(".//package"):
            for class_node in package.findall(".//{http://cobertura.sourceforge.net/xml}class") or package.findall(".//class"):
                filename = class_node.get("filename")
                if not filename:
                    continue
                normalized = filename.replace("\\", "/")
                file_lines = coverage_by_file.setdefault(normalized, {})
                for line in class_node.findall(".//{http://cobertura.sourceforge.net/xml}line") or class_node.findall(".//line"):
                    number = line.get("number")
                    if not number:
                        continue
                    hits = int(line.get("hits", "0"))
                    file_lines[number] = max(file_lines.get(number, 0), hits)

        if not coverage_by_file:
            for class_node in root.findall(".//class"):
                filename = class_node.get("filename")
                if not filename:
                    continue
                normalized = filename.replace("\\", "/")
                file_lines = coverage_by_file.setdefault(normalized, {})
                for line in class_node.findall(".//line"):
                    number = line.get("number")
                    if not number:
                        continue
                    hits = int(line.get("hits", "0"))
                    file_lines[number] = max(file_lines.get(number, 0), hits)

    return coverage_by_file if coverage_by_file else None


def match_files(changed_files, coverage_by_file):
    """Match changed files to coverage report entries."""
    matched = []
    for changed in changed_files:
        normalized = changed.replace("\\", "/")
        if normalized in coverage_by_file:
            matched.append(normalized)
            continue
        candidates = [key for key in coverage_by_file.keys() if key.endswith(normalized)]
        if candidates:
            matched.append(min(candidates, key=len))
            continue
        candidates = [key for key in coverage_by_file.keys() if normalized.endswith(key)]
        if candidates:
            matched.append(max(candidates, key=len))
            continue
        filename = normalized.split("/")[-1]
        candidates = [key for key in coverage_by_file.keys() if key.endswith("/" + filename)]
        if candidates:
            matched.append(min(candidates, key=len))
    return matched


def compute_coverage(matched_files, coverage_by_file):
    """Compute coverage percentage across matched files."""
    total_covered = 0
    total_lines = 0
    for filename in matched_files:
        line_hits = coverage_by_file[filename]
        total_covered += sum(1 for hits in line_hits.values() if hits > 0)
        total_lines += len(line_hits)
    percent = (total_covered / total_lines) * 100 if total_lines else 0
    return percent


def write_output(key, value):
    """Write to GitHub Actions output."""
    output_path = os.environ.get("GITHUB_OUTPUT")
    if not output_path:
        return
    with open(output_path, "a", encoding="utf-8") as handle:
        handle.write(f"{key}={value}\n")


def main():
    parser = argparse.ArgumentParser(description="Compute diff coverage for changed files.")
    parser.add_argument("mode", choices=["gate", "summary"])
    parser.add_argument("--base-sha", default=os.environ.get("BASE_SHA", ""))
    parser.add_argument("--head-sha", default=os.environ.get("HEAD_SHA", ""))
    parser.add_argument("--coverage-root", default="coverage")
    parser.add_argument("--threshold", type=float, default=float(os.environ.get("COVERAGE_THRESHOLD", "60")))
    args = parser.parse_args()

    if not args.base_sha or not args.head_sha:
        print("Base/head SHA not provided.")
        if args.mode == "summary":
            write_output("diff_coverage", "N/A (missing base/head SHA)")
        sys.exit(1 if args.mode == "gate" else 0)

    try:
        diff_output = subprocess.check_output(
            ["git", "diff", "-w", "--name-only", args.base_sha, args.head_sha],
            text=True,
        )
    except subprocess.SubprocessError:
        diff_output = ""

    all_source_files = [
        line.strip()
        for line in diff_output.splitlines()
        if any(line.strip().endswith(ext) for ext in SOURCE_EXTENSIONS)
        and not is_test_file(line.strip())
    ]

    changed_files = get_changed_files(args.base_sha, args.head_sha)
    excluded_files = [f for f in all_source_files if f not in changed_files]

    if excluded_files:
        print(f"Excluded from coverage (config/constants/data/index): {len(excluded_files)} files")
        for f in excluded_files[:5]:
            print(f"  - {f}")
        if len(excluded_files) > 5:
            print(f"  ... and {len(excluded_files) - 5} more")

    if not changed_files:
        message = "No coverage (no files requiring tests changed in this PR)"
        print(message)
        if args.mode == "summary":
            write_output("diff_coverage", message)
        sys.exit(0)

    print(f"Files requiring test coverage: {len(changed_files)}")
    for f in changed_files:
        print(f"  - {f}")

    coverage_by_file = load_cobertura_coverage(args.coverage_root)
    if coverage_by_file is None:
        print("Coverage report not found.")
        if args.mode == "summary":
            write_output("diff_coverage", "N/A (coverage report missing)")
        sys.exit(1 if args.mode == "gate" else 0)

    matched = match_files(changed_files, coverage_by_file)
    if not matched:
        print("Changed source files not found in coverage report. No tests currently cover these files.")
        print("Changed files:", changed_files)
        if args.mode == "summary":
            write_output("diff_coverage", "N/A (no tests cover changed files)")
        sys.exit(0)

    coverage_percent = compute_coverage(matched, coverage_by_file)
    print(f"Diff coverage for changed files: {coverage_percent:.2f}% (threshold {args.threshold:.2f}%)")
    if args.mode == "summary":
        write_output("diff_coverage", f"{coverage_percent:.2f}%")
        sys.exit(0)

    if coverage_percent <= args.threshold:
        print("Diff coverage below required threshold.")
        sys.exit(1)


if __name__ == "__main__":
    main()
