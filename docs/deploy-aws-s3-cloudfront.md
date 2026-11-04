# AWS S3 + CloudFront deployment (GitHub Actions)

This document describes how the frontend is built, versioned, and published to Amazon S3 with Amazon CloudFront, including manual rollback. The source of truth for behavior is the workflow YAML; this file is an operator-focused summary.

| Workflow            | Path                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| Deploy              | [`.github/workflows/deploy-to-aws.yml`](../.github/workflows/deploy-to-aws.yml)                   |
| Rollback            | [`.github/workflows/rollback-s3-release.yml`](../.github/workflows/rollback-s3-release.yml)       |
| Maintenance toggle  | [`.github/workflows/toggle-maintenance-mode.yml`](../.github/workflows/toggle-maintenance-mode.yml) — updates CloudFront KeyValueStore, then invalidates the same HTML paths as deploy |

---

## Purpose

- **Build** the Vite app with a **versioned public base path** so static assets are addressed under `/releases/<version>/`.
- **Upload** the full build to **`s3://<bucket>/releases/<version>/`** and copy **`index.html`** and **`maintenance.html`** to the bucket root so the live entry and maintenance page stay at fixed paths while chunks live under the version prefix.
- **Invalidate** CloudFront for **`/`**, **`/index.html`**, and **`/maintenance.html`** (separate cache keys) so clients pick up fresh HTML without purging **`/releases/...`** or the whole distribution.

---

## Triggers and target environment

| Event                                            | Resolves to  | Deploy behavior                                                                                                            |
| ------------------------------------------------ | ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Push to **`develop`**                            | `dev`        | Build then **immediate** S3 + CloudFront (`deploy-direct`).                                                                |
| Push to **`release/<version>`**                  | `stg`        | Build uses **`stg`** secrets; S3/CloudFront runs only after approval on **`deploy-stg-approved`** (`stg-deploy-approval`). |
| Push to **`production`**                         | `prod`       | Build uses **`prod`** secrets; deploy after approval on **`deploy-prod-approved`** (`prod-deploy-approval`).               |
| **`workflow_dispatch`** → `dev` / `stg` / `prod` | Chosen input | Same rules as above: `dev` deploys immediately; `stg` / `prod` require the matching approval job.                          |

---

## GitHub Environments and secrets placement

Do **not** put required reviewers on the environments used **only** for compile-time secrets; that would block the build before a deployable artifact exists.

| GitHub Environment         | Used by                                                      | Role                                                                                  |
| -------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| **`dev`**                  | Build + `deploy-direct`, maintenance toggle when input `dev` | Vite secrets and AWS deploy secrets (including **`CLOUDFRONT_DISTRIBUTION_ID`**) in one place. |
| **`stg`**                  | **`build` job only** when targeting staging                  | **`VITE_*`** (and any other build-time secrets on that env). No deploy approval here. |
| **`prod`**                 | **`build` job only** when targeting production               | Same as `stg` for production builds.                                                  |
| **`stg-deploy-approval`**  | **`deploy-stg-approved`**, rollback when `environment=stg`, maintenance toggle when input `stg` | Required reviewers + **IAM / S3 / CloudFront** secrets for staging (`CLOUDFRONT_DISTRIBUTION_ID` lives here, not on **`stg`**). |
| **`prod-deploy-approval`** | **`deploy-prod-approved`**, rollback when `environment=prod`, maintenance toggle when input `prod` | Same for production (`CLOUDFRONT_DISTRIBUTION_ID` on this env, not on **`prod`**). |

---

## Job flow

```mermaid
flowchart TD
  buildJob[build]
  buildJob --> artifact[Artifact frontend-dist]
  artifact --> gate{Approval_or_dev_path}
  gate -->|stg_approval_required| stgDeploy[deploy-stg-approved]
  gate -->|prod_approval_required| prodDeploy[deploy-prod-approved]
  gate -->|deploy_env_is_dev| directDeploy[deploy-direct]
```

`deploy-direct` runs only when `needs.build.outputs.deploy_env == 'dev'` (not merely when both approval flags are false), so a bug in those flags cannot trigger an ungated staging or production deploy.

- **`build`**: checkout, optional stale-run guard, Node install, **set release version**, **`npm run build -- --base "/releases/<version>/"`**, upload `dist/` as `frontend-dist`.
- **`deploy-stg-approved` / `deploy-prod-approved` / `deploy-direct`**: download artifact, assume AWS role via OIDC, sync to S3, copy root `index.html` and `maintenance.html`, invalidate CloudFront for **`/`**, **`/index.html`**, **`/maintenance.html`**.

---

## Release version

- **Format:** `{deploy_env}-{short_sha}` where `short_sha` is the first **7** characters of the commit SHA (e.g. `dev-433649f`, `stg-a1b2c3d`, `prod-x9y8z7w`).
- **Computed in** the `Set release version` step (`deploy_env` from metadata + `cut -c1-7` on `github.sha`); exposed as job output `release_version` for downstream jobs.
- **Consumed in build** as Vite base:

  ```bash
  npm run build -- --base "/releases/${{ steps.set-version.outputs.release_version }}/"
  ```

That value appears in the built **`index.html`** as `/releases/<version>/...` in `<script>` and `<link>` URLs, so you can infer the live release from “View Page Source” on `/`.

---

## S3 object layout

After a successful deploy:

| Location                            | Contents                                                                                                                                                                                |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `s3://<bucket>/releases/<version>/` | Full **`dist/`** tree for that build. Two `aws s3 sync` passes: long-lived cache for non-HTML assets (`--delete` scoped to this prefix); short/no-cache for `*.html` under this prefix. |
| `s3://<bucket>/index.html`          | Copy of **`dist/index.html`** at the **bucket root** with no-cache headers. This is what users load at `/` (via CloudFront default root object or `/index.html`).                       |
| `s3://<bucket>/maintenance.html`    | Copy of **`dist/maintenance.html`** at the **bucket root** with no-cache headers. Served when maintenance mode is on (CloudFront viewer-request Function + KeyValueStore rewrite).     |

Older **`releases/<older-version>/`** prefixes are **not** removed automatically; plan lifecycle rules or manual cleanup if the bucket should stay bounded. Legacy objects at the bucket root from **pre-versioning** flat syncs may still exist until deleted.

---

## CloudFront

- **Origin:** the same S3 bucket (or website endpoint, depending on how the distribution was created). The workflow does not change Terraform or console settings.
- **Origin Path:** leave **empty**. Do **not** set Origin Path to a single `releases/...` folder; each deploy uses a new version prefix, and root **`index.html`** must remain at the bucket root.
- **Invalidation:** deploy, rollback, and maintenance toggle call `create-invalidation` with **`/`**, **`/index.html`**, and **`/maintenance.html`**. CloudFront caches each path separately; clearing one does not clear the others. Do **not** invalidate `/*` or `/releases/...` — hashed assets under `/releases/<version>/assets/...` stay edge-cached because new deploys use new URLs in the updated root HTML. Invalidation drops the current edge copy only; it does not change TTL or `Cache-Control` on S3.

---

## Rollback workflow

[`.github/workflows/rollback-s3-release.yml`](../.github/workflows/rollback-s3-release.yml) is **`workflow_dispatch`** only.

**Inputs**

- **`environment`:** `dev` | `stg` | `prod` (must match the GitHub Environment that supplies secrets; `stg` / `prod` use the same approval envs as deploy).
- **`release_version`:** folder name under `releases/`, e.g. `stg-a1b2c3d` (must match an existing `.../releases/<version>/index.html`).

**Steps**

1. Verify `s3://<bucket>/releases/<release_version>/index.html` exists.
2. Copy that object to `s3://<bucket>/index.html` (no-cache headers, `text/html`).
3. Invalidate CloudFront **`/`**, **`/index.html`**, and **`/maintenance.html`** (same as deploy; rollback only recopies `index.html`).

No rebuild; assets for that release must still exist under `releases/<release_version>/`.

---

## Secrets checklist

Configure these in the **appropriate** GitHub Environments (see table above).

**AWS (OIDC deploy / rollback)**

| Secret                       | Purpose                                                                                                           |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `IAM_ROLE`                   | ARN of the IAM role assumed by `aws-actions/configure-aws-credentials` (trust policy must allow the repo’s OIDC). |
| `AWS_REGION`                 | Region for AWS API calls.                                                                                         |
| `S3_BUCKET_NAME`             | Target bucket for sync and `index.html`.                                                                          |
| `CLOUDFRONT_DISTRIBUTION_ID` | Distribution to invalidate on **`/`**, **`/index.html`**, **`/maintenance.html`** (on **`dev`**, **`stg-deploy-approval`**, **`prod-deploy-approval`** — not build-only **`stg`** / **`prod`**). |

**Build-time (`dev` / `stg` / `prod` on the build job)**

| Secret                            | Purpose            |
| --------------------------------- | ------------------ |
| `VITE_API_ACCOUNT_MANAGEMENT_URL` | Vite env at build. |
| `VITE_API_BASE_URL`               | Vite env at build. |
| `VITE_APP_BASE`                   | Vite env at build. |
| `VITE_CLIENT_ID`                  | Vite env at build. |
| `VITE_TID_URL_BASE`               | Vite env at build. |
| `VITE_GAINSIGHT_PX_TAG`           | Gainsight PX product key (optional; app runs without it). |

Exact names must match the **`build`** job `env` block in `deploy-to-aws.yml`.

---

## Operational notes

**Stale-run guard** (push to `release/**` or `production`): the workflow fetches the branch tip and fails if the run is not the latest commit on that branch, to avoid deploying an outdated build after fast-forward pushes.

**Concurrency:** the concurrency group is keyed by resolved environment (`dev`, `stg`, `prod`). For **`stg`**, `cancel-in-progress` is **true**, so a newer staging workflow can cancel an in-progress one; other environments use the workflow default (`false` for prod/dev in the current file—refer to `concurrency` in YAML if this changes).

**Duplicated deploy-target expression:** the same `github.ref` / `workflow_dispatch.environment` conditional that resolves `dev` | `stg` | `prod` appears under `concurrency`, `jobs.build.environment`, and the `meta` step. Workflow-level concurrency and `build.environment` cannot use `steps.meta.outputs`; keep those copies identical (see YAML header comment).

**Finding `release_version` after a deploy:** use the GitHub Actions job summary / logs, or open the live site’s HTML source and read the `/releases/<version>/` segment in asset URLs.

---

## Related files

- [`.github/workflows/deploy-to-aws.yml`](../.github/workflows/deploy-to-aws.yml) — full trigger, job, and shell logic.
- [`.github/workflows/rollback-s3-release.yml`](../.github/workflows/rollback-s3-release.yml) — rollback only.
- [`.github/workflows/toggle-maintenance-mode.yml`](../.github/workflows/toggle-maintenance-mode.yml) — maintenance KeyValueStore flag + CloudFront invalidation.
