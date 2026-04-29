# Cloudflare MCP Server with Pages Support

A standalone stdio MCP server for Cloudflare with full **Pages** support.

## Features

- **Pages Projects**: List, get, create, edit, delete, purge cache
- **Pages Deployments**: List (with pagination), get, retry, rollback
- **Deployment File Discovery**: Automatically find files via `_routes.json`, `_headers`, `sitemap.xml`, `robots.txt`, and HTML scraping
- **File Fetching**: Read any file from a deployment by path
- **Custom Domains**: List, add, remove domains from Pages projects
- **Build Logs**: Fetch deployment build logs for debugging
- **Environment Variables**: List, set (create/update), bulk set, copy between environments, delete
- **GitHub Integration**: Connect repos to Pages for automatic deployments
- **Stdio Transport**: Runs locally as a CLI tool

## Tools

| Tool | Description |
|------|-------------|
| `pages_projects_list` | List all Pages projects (supports `page` and `per_page` pagination) |
| `pages_project_get` | Get project details |
| `pages_project_create` | Create project (with optional GitHub source) |
| `pages_project_edit` | Edit project build settings and source configuration |
| `pages_project_delete` | Delete a project |
| `pages_project_purge_cache` | Purge build cache |
| `pages_deployments_list` | List deployments (supports `page` and `per_page` pagination) |
| `pages_deployment_get` | Get deployment details |
| `pages_deployment_retry` | Retry a failed deployment |
| `pages_deployment_rollback` | Rollback to a previous deployment |
| `pages_deployment_list_files` | Discover files in a deployment using multiple strategies |
| `pages_deployment_fetch_file` | Fetch a specific file from a deployment |
| `pages_deployment_logs_get` | Get build logs for a deployment (debugging) |
| `pages_project_domains_list` | List custom domains for a project |
| `pages_project_domain_add` | Add a custom domain to a project |
| `pages_project_domain_delete` | Remove a custom domain |
| `pages_env_vars_list` | List environment variables (production/preview) |
| `pages_env_var_set` | Set or update an environment variable (create or overwrite) |
| `pages_env_var_delete` | Delete an environment variable |
| `pages_env_vars_bulk_set` | Set multiple environment variables at once via JSON |
| `pages_env_vars_copy` | Copy environment variables between production and preview |
| `cloudflare_account_info` | Show account status |

## Usage

### Environment Variables

```bash
export CLOUDFLARE_API_TOKEN="your-api-token"
export CLOUDFLARE_ACCOUNT_ID="your-account-id"
```

Create an API token at https://dash.cloudflare.com/profile/api-tokens with:
- **Zone:Read**
- **Page Rules:Edit**
- **Cloudflare Pages:Edit**

### Run

```bash
npx @sitechfromgeorgia/mcp-server-cloudflare
```

### MCP Config

```json
{
  "mcpServers": {
    "cloudflare-pages": {
      "command": "npx",
      "args": ["@sitechfromgeorgia/mcp-server-cloudflare"],
      "env": {
        "CLOUDFLARE_API_TOKEN": "your-token",
        "CLOUDFLARE_ACCOUNT_ID": "your-account-id"
      }
    }
  }
}
```

## Snowden's Workflow

1. Create private GitHub repo via GitHub MCP
2. Create Pages project via `pages_project_create` with GitHub source
3. Done — pushes to `main` auto-deploy

## Building

```bash
npm install
npm run build
```

Output: `dist/index.js`
