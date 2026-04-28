# Cloudflare MCP Server with Pages Support

A standalone stdio MCP server for Cloudflare with full **Pages** support.

## Features

- **Pages Projects**: List, get, create, delete
- **Pages Deployments**: List, get, retry
- **GitHub Integration**: Connect repos to Pages for automatic deployments
- **Stdio Transport**: Runs locally as a CLI tool

## Tools

| Tool | Description |
|------|-------------|
| `pages_projects_list` | List all Pages projects |
| `pages_project_get` | Get project details |
| `pages_project_create` | Create project (with optional GitHub source) |
| `pages_project_delete` | Delete a project |
| `pages_deployments_list` | List deployments |
| `pages_deployment_get` | Get deployment details |
| `pages_deployment_retry` | Retry a failed deployment |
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
