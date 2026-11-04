"""
Link GitHub PR to Jira Issue.

This script extracts the Jira issue key (GSSEP-XXX) from a PR title or branch name
and adds a web link to the corresponding Jira issue pointing to the GitHub PR.

Usage:
    python link_jira_pr.py

Environment Variables (required):
    JIRA_BASE_URL   - Jira instance URL (e.g., https://jira.trimble.tools)
    JIRA_PAT        - Jira Personal Access Token (for Jira Server/Data Center)
    PR_TITLE        - GitHub PR title
    PR_URL          - GitHub PR URL
    PR_NUMBER       - GitHub PR number
    PR_BRANCH       - GitHub PR source branch name (optional)
"""

import os
import re
import sys

from jira import JIRA
from jira.exceptions import JIRAError


ISSUE_KEY_PATTERN = re.compile(r"GSSEP-\d+", re.IGNORECASE)


def get_env_var(name: str, required: bool = True) -> str | None:
    """Get environment variable with optional requirement check."""
    value = os.environ.get(name, "").strip()
    if required and not value:
        print(f"ERROR: Required environment variable '{name}' is not set or empty.")
        sys.exit(1)
    return value if value else None


def create_jira_client(base_url: str, pat: str) -> JIRA:
    """
    Create a Jira client for Jira Server/Data Center using PAT.

    For Jira Server/Data Center, Personal Access Tokens (PAT) are used
    with token_auth parameter.
    """
    return JIRA(server=base_url, token_auth=pat)


def extract_issue_key(pr_title: str, pr_branch: str) -> str | None:
    """
    Extract Jira issue key from PR title or branch name.

    Tries PR title first (primary), then branch name (fallback).
    """
    match = ISSUE_KEY_PATTERN.search(pr_title)
    if match:
        return match.group(0).upper()

    match = ISSUE_KEY_PATTERN.search(pr_branch)
    if match:
        return match.group(0).upper()

    return None


def check_link_exists(jira_client: JIRA, issue_key: str, pr_url: str) -> bool:
    """Check if a link to the PR already exists on the Jira issue."""
    try:
        remote_links = jira_client.remote_links(issue_key)
        for link in remote_links:
            if hasattr(link, "object") and hasattr(link.object, "url"):
                if link.object.url == pr_url:
                    return True
    except JIRAError:
        pass
    return False


def add_pr_link(
    jira_client: JIRA, issue_key: str, pr_url: str, pr_number: str, pr_title: str
) -> bool:
    """Add a web link to the Jira issue pointing to the GitHub PR."""
    display_title = ISSUE_KEY_PATTERN.sub("", pr_title).strip()
    display_title = re.sub(r"^[\[\]\s:/-]+", "", display_title).strip()

    link_title = f"PR #{pr_number}: {display_title}" if display_title else f"PR #{pr_number}"

    if len(link_title) > 100:
        link_title = link_title[:97] + "..."

    try:
        jira_client.add_simple_link(
            issue_key,
            {
                "url": pr_url,
                "title": link_title,
            },
        )
        return True
    except JIRAError as e:
        print(f"ERROR: Failed to add link to {issue_key}: {e.text if hasattr(e, 'text') else str(e)}")
        return False


def main() -> int:
    """Main entry point."""
    print("=" * 60)
    print("Jira PR Link - Linking GitHub PR to Jira Issue")
    print("=" * 60)

    jira_base_url = get_env_var("JIRA_BASE_URL")
    jira_pat = get_env_var("JIRA_PAT")
    pr_title = get_env_var("PR_TITLE")
    pr_url = get_env_var("PR_URL")
    pr_number = get_env_var("PR_NUMBER")
    pr_branch = get_env_var("PR_BRANCH", required=False) or ""

    print(f"PR #{pr_number}: {pr_title}")
    print(f"PR URL: {pr_url}")
    print(f"Branch: {pr_branch}")

    issue_key = extract_issue_key(pr_title, pr_branch)
    if not issue_key:
        print("WARNING: No Jira issue key (GSSEP-XXX) found in PR title or branch name.")
        print("Skipping Jira link creation.")
        return 0

    print(f"Jira Issue: {issue_key}")
    print(f"Jira URL: {jira_base_url}/browse/{issue_key}")

    print("\nConnecting to Jira (using Personal Access Token)...")
    try:
        jira = create_jira_client(jira_base_url, jira_pat)
    except JIRAError as e:
        print(f"ERROR: Failed to connect to Jira: {e.text if hasattr(e, 'text') else str(e)}")
        return 1
    except Exception as e:
        print(f"ERROR: Failed to connect to Jira: {str(e)}")
        return 1

    print(f"Verifying issue {issue_key} exists...")
    try:
        issue = jira.issue(issue_key)
        print(f"Found issue: {issue.fields.summary}")
    except JIRAError as e:
        if "Issue Does Not Exist" in str(e) or "404" in str(e):
            print(f"WARNING: Jira issue {issue_key} does not exist.")
            print("Skipping Jira link creation.")
            return 0
        print(f"ERROR: Failed to fetch issue {issue_key}: {e.text if hasattr(e, 'text') else str(e)}")
        return 1

    print("Checking for existing links...")
    if check_link_exists(jira, issue_key, pr_url):
        print(f"Link to PR #{pr_number} already exists on {issue_key}. Skipping.")
        return 0

    print(f"Adding link to PR #{pr_number} on {issue_key}...")
    if add_pr_link(jira, issue_key, pr_url, pr_number, pr_title):
        print(f"Successfully linked PR #{pr_number} to {issue_key}")
        print(f"View at: {jira_base_url}/browse/{issue_key}")
        return 0
    else:
        print("WARNING: Failed to add link, but continuing without failing CI.")
        return 0


if __name__ == "__main__":
    sys.exit(main())
