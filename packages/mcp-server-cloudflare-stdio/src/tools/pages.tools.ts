// @ts-nocheck
import { z } from 'zod'
import {
  handlePagesProjectsList,
  handlePagesProjectGet,
  handlePagesProjectCreate,
  handlePagesProjectEdit,
  handlePagesProjectDelete,
  handlePagesProjectPurgeCache,
  handlePagesDeploymentsList,
  handlePagesDeploymentGet,
  handlePagesDeploymentRetry,
  handlePagesDeploymentRollback,
  handlePagesDeploymentFetchFile,
  handlePagesDeploymentListFiles,
  handlePagesProjectDomainsList,
  handlePagesProjectDomainAdd,
  handlePagesProjectDomainDelete,
  handlePagesDeploymentLogsGet,
  handlePagesEnvVarsList,
  handlePagesEnvVarSet,
  handlePagesEnvVarDelete,
  handlePagesEnvVarsBulkSet,
  handlePagesEnvVarsCopy,
} from '../api/pages.api.js'
import type { Config } from '../config.js'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'

const projectNameParam = z.string().describe('The name of the Cloudflare Pages project')
const deploymentIdParam = z.string().describe('The ID of the deployment (or "production" / "latest" for the current production deployment)')

export function registerPagesTools(server: McpServer, config: Config) {
  // 1. List Pages projects
  server.tool(
    'pages_projects_list',
    'List all Cloudflare Pages projects in your account. Returns project names, subdomains, connected domains, and latest deployment info. Note: Cloudflare API returns all projects in a single request (pagination is not supported for projects).',
    {},
    {
      title: 'List Pages Projects',
      readOnlyHint: true,
      destructiveHint: false,
    },
    async () => {
      try {
        const result = await handlePagesProjectsList(config)
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error listing Pages projects: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 2. Get Pages project
  server.tool(
    'pages_project_get',
    'Get detailed information about a specific Cloudflare Pages project including source configuration, build settings, and deployment status.',
    {
      project_name: projectNameParam,
    },
    {
      title: 'Get Pages Project',
      readOnlyHint: true,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const project = await handlePagesProjectGet(config, params.project_name)
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(project, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error getting Pages project: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 3. Create Pages project
  server.tool(
    'pages_project_create',
    `Create a new Cloudflare Pages project. You can optionally connect a GitHub repository for automatic deployments.

GitHub Integration:
- Set source_type to "github" and provide github_owner, github_repo, and production_branch
- The GitHub repository must already be authorized in your Cloudflare dashboard
- Once connected, pushes to the production branch will automatically trigger deployments
- Pull requests will create preview deployments

Use this tool when:
- A user wants to deploy a website to Cloudflare Pages
- A user has a GitHub repo and wants to connect it to Pages
- You need to set up a new Pages project before deploying

After creating the project with a GitHub source, pushes to the production branch will automatically trigger deployments.`,
    {
      name: z.string().describe('Name for the new Pages project (must be unique across Cloudflare)'),
      source_type: z
        .enum(['github', 'none'])
        .optional()
        .describe('Source type for the project. Use "github" to connect a GitHub repo, or omit for no source.'),
      github_owner: z
        .string()
        .optional()
        .describe('GitHub repository owner (required if source_type is "github")'),
      github_repo: z
        .string()
        .optional()
        .describe('GitHub repository name (required if source_type is "github")'),
      production_branch: z
        .string()
        .optional()
        .describe('Git branch to deploy from (default: "main")'),
      build_command: z.string().optional().describe('Build command (e.g., "npm run build")'),
      destination_dir: z.string().optional().describe('Directory containing built files (e.g., "dist", "build", "out")'),
      root_dir: z.string().optional().describe('Root directory of the project within the repo'),
    },
    {
      title: 'Create Pages Project',
      readOnlyHint: false,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const source =
          params.source_type === 'github'
            ? {
                type: 'github' as const,
                config: {
                  owner: params.github_owner ?? '',
                  repo_name: params.github_repo ?? '',
                  production_branch: params.production_branch ?? 'main',
                  pr_comments_enabled: true,
                  deployments_enabled: true,
                },
              }
            : undefined

        const project = await handlePagesProjectCreate(config, {
          name: params.name,
          source,
          build_config:
            params.build_command || params.destination_dir || params.root_dir
              ? {
                  build_command: params.build_command,
                  destination_dir: params.destination_dir,
                  root_dir: params.root_dir,
                }
              : undefined,
        })

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  success: true,
                  message: `Pages project "${project.name}" created successfully.`,
                  project,
                  next_steps: source
                    ? [
                        `GitHub repo ${source.config.owner}/${source.config.repo_name} connected.`,
                        `Pushes to ${source.config.production_branch} will automatically deploy.`,
                        `Visit https://dash.cloudflare.com/${config.accountId}/pages/view/${project.name} to manage.`,
                      ]
                    : ['Connect a source or upload files to deploy.'],
                },
                null,
                2
              ),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error creating Pages project: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 4. Edit Pages project
  server.tool(
    'pages_project_edit',
    'Update an existing Cloudflare Pages project. Change build settings, source configuration, or other project attributes. Use this when you need to modify a project after creation.',
    {
      project_name: projectNameParam,
      source_type: z
        .enum(['github', 'none'])
        .optional()
        .describe('Change source type. Use "github" to connect/update GitHub source.'),
      github_owner: z.string().optional().describe('GitHub repository owner'),
      github_repo: z.string().optional().describe('GitHub repository name'),
      production_branch: z.string().optional().describe('Production branch name'),
      build_command: z.string().optional().describe('Build command'),
      destination_dir: z.string().optional().describe('Build output directory'),
      root_dir: z.string().optional().describe('Project root directory'),
    },
    {
      title: 'Edit Pages Project',
      readOnlyHint: false,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const source =
          params.source_type === 'github'
            ? {
                type: 'github' as const,
                config: {
                  owner: params.github_owner ?? '',
                  repo_name: params.github_repo ?? '',
                  production_branch: params.production_branch ?? 'main',
                  pr_comments_enabled: true,
                  deployments_enabled: true,
                },
              }
            : undefined

        const project = await handlePagesProjectEdit(config, params.project_name, {
          source,
          build_config:
            params.build_command || params.destination_dir || params.root_dir
              ? {
                  build_command: params.build_command,
                  destination_dir: params.destination_dir,
                  root_dir: params.root_dir,
                }
              : undefined,
        })

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  success: true,
                  message: `Pages project "${project.name}" updated successfully.`,
                  project,
                },
                null,
                2
              ),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error editing Pages project: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 5. Delete Pages project
  server.tool(
    'pages_project_delete',
    'Delete a Cloudflare Pages project and all its deployments. This action is irreversible.',
    {
      project_name: projectNameParam,
    },
    {
      title: 'Delete Pages Project',
      readOnlyHint: false,
      destructiveHint: true,
    },
    async (params) => {
      try {
        await handlePagesProjectDelete(config, params.project_name)
        return {
          content: [
            {
              type: 'text' as const,
              text: `Pages project "${params.project_name}" deleted successfully.`,
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error deleting Pages project: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 6. Purge build cache
  server.tool(
    'pages_project_purge_cache',
    'Purge the build cache for a Cloudflare Pages project. Use this when builds are failing due to stale cache or when you want to force a clean build.',
    {
      project_name: projectNameParam,
    },
    {
      title: 'Purge Pages Build Cache',
      readOnlyHint: false,
      destructiveHint: false,
    },
    async (params) => {
      try {
        await handlePagesProjectPurgeCache(config, params.project_name)
        return {
          content: [
            {
              type: 'text' as const,
              text: `Build cache for "${params.project_name}" purged successfully. The next deployment will be a clean build.`,
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error purging cache: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 7. List deployments
  server.tool(
    'pages_deployments_list',
    'List all deployments for a Cloudflare Pages project. Shows deployment IDs, environments, URLs, and build stage statuses. Supports pagination.',
    {
      project_name: projectNameParam,
      page: z.string().optional().describe('Page number (1-indexed). Default: 1'),
      per_page: z.string().optional().describe('Items per page (max 100). Default: 25'),
    },
    {
      title: 'List Pages Deployments',
      readOnlyHint: true,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const result = await handlePagesDeploymentsList(config, params.project_name, {
          page: params.page ? parseInt(params.page, 10) : 1,
          per_page: params.per_page ? Math.min(parseInt(params.per_page, 10), 100) : 25,
        })
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error listing deployments: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 8. Get deployment
  server.tool(
    'pages_deployment_get',
    'Get detailed information about a specific Pages deployment including all build stages and their statuses.',
    {
      project_name: projectNameParam,
      deployment_id: deploymentIdParam,
    },
    {
      title: 'Get Pages Deployment',
      readOnlyHint: true,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const deployment = await handlePagesDeploymentGet(config, params.project_name, params.deployment_id)
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(deployment, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error getting deployment: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 9. Retry deployment
  server.tool(
    'pages_deployment_retry',
    'Retry a failed Cloudflare Pages deployment. Use this when a deployment failed and you want to attempt it again without pushing new code.',
    {
      project_name: projectNameParam,
      deployment_id: deploymentIdParam,
    },
    {
      title: 'Retry Pages Deployment',
      readOnlyHint: false,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const deployment = await handlePagesDeploymentRetry(
          config,
          params.project_name,
          params.deployment_id
        )
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  success: true,
                  message: `Deployment ${deployment.id} retry initiated.`,
                  deployment,
                },
                null,
                2
              ),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error retrying deployment: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 9.5 Rollback deployment
  server.tool(
    'pages_deployment_rollback',
    'Rollback a Cloudflare Pages project to a previous deployment. This makes the specified deployment the current production deployment.',
    {
      project_name: projectNameParam,
      deployment_id: deploymentIdParam,
    },
    {
      title: 'Rollback Pages Deployment',
      readOnlyHint: false,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const deployment = await handlePagesDeploymentRollback(
          config,
          params.project_name,
          params.deployment_id
        )
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  success: true,
                  message: `Deployment ${deployment.id} rollback initiated.`,
                  deployment,
                },
                null,
                2
              ),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error rolling back deployment: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 9.6 List deployment files
  server.tool(
    'pages_deployment_list_files',
    'Discover files in a Cloudflare Pages deployment. Tries multiple strategies: _routes.json, _headers, sitemap.xml, robots.txt, and index.html link scraping. Returns discovered file paths that can then be fetched with pages_deployment_fetch_file.',
    {
      project_name: projectNameParam,
      deployment_id: deploymentIdParam,
    },
    {
      title: 'List Files in Pages Deployment',
      readOnlyHint: true,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const result = await handlePagesDeploymentListFiles(
          config,
          params.project_name,
          params.deployment_id
        )
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error listing deployment files: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 10. Fetch file from deployment
  server.tool(
    'pages_deployment_fetch_file',
    `Fetch a specific file from a Cloudflare Pages deployment. Use this to view or download files that are deployed on Pages.

You can use "production" or "latest" as the deployment_id to fetch from the current live deployment.

Common use cases:
- View index.html or other HTML files
- Check CSS/JS files
- Download images or assets
- Inspect configuration files

After fetching, you can save the content to a local file or repo using file tools.`,
    {
      project_name: projectNameParam,
      deployment_id: deploymentIdParam,
      file_path: z.string().describe('Path to the file (e.g., "/index.html", "/styles.css", "/api/config.json")'),
    },
    {
      title: 'Fetch File from Pages Deployment',
      readOnlyHint: true,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const result = await handlePagesDeploymentFetchFile(
          config,
          params.project_name,
          params.deployment_id,
          params.file_path
        )
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  url: result.url,
                  content_type: result.contentType,
                  size: result.size,
                  content: result.content,
                },
                null,
                2
              ),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error fetching file: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 11. List custom domains
  server.tool(
    'pages_project_domains_list',
    'List all custom domains associated with a Cloudflare Pages project. Shows domain names and their validation statuses.',
    {
      project_name: projectNameParam,
    },
    {
      title: 'List Pages Project Domains',
      readOnlyHint: true,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const result = await handlePagesProjectDomainsList(config, params.project_name)
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error listing domains: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 12. Add custom domain
  server.tool(
    'pages_project_domain_add',
    'Add a custom domain to a Cloudflare Pages project. The domain must already have DNS managed by Cloudflare. After adding, you may need to configure DNS records.',
    {
      project_name: projectNameParam,
      domain_name: z.string().describe('The custom domain to add (e.g., "example.com", "www.example.com")'),
    },
    {
      title: 'Add Custom Domain to Pages',
      readOnlyHint: false,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const result = await handlePagesProjectDomainAdd(config, params.project_name, params.domain_name)
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error adding domain: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 13. Delete custom domain
  server.tool(
    'pages_project_domain_delete',
    'Remove a custom domain from a Cloudflare Pages project. This will stop serving the project on that domain.',
    {
      project_name: projectNameParam,
      domain_name: z.string().describe('The custom domain to remove'),
    },
    {
      title: 'Delete Custom Domain from Pages',
      readOnlyHint: false,
      destructiveHint: true,
    },
    async (params) => {
      try {
        const result = await handlePagesProjectDomainDelete(config, params.project_name, params.domain_name)
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error deleting domain: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 14. Get deployment logs
  server.tool(
    'pages_deployment_logs_get',
    'Fetch build logs for a specific Cloudflare Pages deployment. Use this to debug failed builds or inspect the build process.',
    {
      project_name: projectNameParam,
      deployment_id: deploymentIdParam,
    },
    {
      title: 'Get Pages Deployment Logs',
      readOnlyHint: true,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const result = await handlePagesDeploymentLogsGet(
          config,
          params.project_name,
          params.deployment_id
        )
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error fetching logs: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 15. List environment variables
  server.tool(
    'pages_env_vars_list',
    'List all environment variables for a Cloudflare Pages project, separated by production and preview environments.',
    {
      project_name: projectNameParam,
    },
    {
      title: 'List Pages Environment Variables',
      readOnlyHint: true,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const result = await handlePagesEnvVarsList(config, params.project_name)
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error listing env vars: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 16. Set environment variable
  server.tool(
    'pages_env_var_set',
    'Set (create or update) an environment variable for a Cloudflare Pages project. If the key already exists, its value will be overwritten. You can set it for production or preview environment. Use secret_text type for sensitive values like API keys.',
    {
      project_name: projectNameParam,
      environment: z.enum(['production', 'preview']).describe('Which environment to set the variable for'),
      key: z.string().describe('Variable name (e.g., "NODE_VERSION", "API_KEY")'),
      value: z.string().describe('Variable value'),
      secret: z.boolean().optional().describe('If true, the value will be stored as a secret and hidden from the UI. Default: false'),
    },
    {
      title: 'Set Pages Environment Variable',
      readOnlyHint: false,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const result = await handlePagesEnvVarSet(
          config,
          params.project_name,
          params.environment,
          params.key,
          params.value,
          params.secret ?? false
        )
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error setting env var: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 17. Delete environment variable
  server.tool(
    'pages_env_var_delete',
    'Delete an environment variable from a Cloudflare Pages project.',
    {
      project_name: projectNameParam,
      environment: z.enum(['production', 'preview']).describe('Which environment to delete the variable from'),
      key: z.string().describe('Variable name to delete'),
    },
    {
      title: 'Delete Pages Environment Variable',
      readOnlyHint: false,
      destructiveHint: true,
    },
    async (params) => {
      try {
        const result = await handlePagesEnvVarDelete(
          config,
          params.project_name,
          params.environment,
          params.key
        )
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error deleting env var: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 18. Bulk set environment variables
  server.tool(
    'pages_env_vars_bulk_set',
    'Set multiple environment variables at once for a Cloudflare Pages project. Useful when you need to configure many variables together. Each variable can be plain_text or secret_text. If a key already exists, its value will be overwritten.',
    {
      project_name: projectNameParam,
      environment: z.enum(['production', 'preview']).describe('Which environment to set the variables for'),
      vars: z.string().describe(`JSON object where keys are variable names and values are objects with { value: string, secret?: boolean }. Example: {"API_KEY": {"value": "abc123", "secret": true}, "NODE_VERSION": {"value": "20", "secret": false}}`),
    },
    {
      title: 'Bulk Set Pages Environment Variables',
      readOnlyHint: false,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const parsedVars = JSON.parse(params.vars)
        if (typeof parsedVars !== 'object' || parsedVars === null || Array.isArray(parsedVars)) {
          throw new Error('vars must be a JSON object')
        }
        const result = await handlePagesEnvVarsBulkSet(
          config,
          params.project_name,
          params.environment,
          parsedVars
        )
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error bulk setting env vars: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )

  // 19. Copy environment variables between environments
  server.tool(
    'pages_env_vars_copy',
    'Copy environment variables from one environment to another (production → preview or preview → production) for a Cloudflare Pages project. By default copies all variables, or specify specific keys to copy.',
    {
      project_name: projectNameParam,
      from_environment: z.enum(['production', 'preview']).describe('Source environment to copy from'),
      to_environment: z.enum(['production', 'preview']).describe('Target environment to copy to'),
      keys: z.string().optional().describe(`Comma-separated list of variable names to copy. If omitted, ALL variables will be copied. Example: "API_KEY,NODE_VERSION"`),
    },
    {
      title: 'Copy Pages Environment Variables',
      readOnlyHint: false,
      destructiveHint: false,
    },
    async (params) => {
      try {
        const keys = params.keys ? params.keys.split(',').map(k => k.trim()).filter(Boolean) : undefined
        const result = await handlePagesEnvVarsCopy(
          config,
          params.project_name,
          params.from_environment,
          params.to_environment,
          keys
        )
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        }
      } catch (e) {
        return {
          content: [
            {
              type: 'text' as const,
              text: `Error copying env vars: ${e instanceof Error ? e.message : String(e)}`,
            },
          ],
        }
      }
    }
  )
}
