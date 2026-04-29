import { getCloudflareClient } from './client.js'
import type { Config } from '../config.js'

/**
 * List all Pages projects for an account.
 * Note: Cloudflare Pages Projects API does not support pagination.
 * All projects are returned in a single request.
 */
export async function handlePagesProjectsList(
  config: Config,
  _params: { page?: number; per_page?: number } = {}
) {
  const client = getCloudflareClient(config)

  const projects = await client.pages.projects.list({
    account_id: config.accountId,
  })

  const results: Array<{
    name: string
    subdomain: string | null
    domains: string[]
    source?: { type: string; config?: Record<string, unknown> }
    latest_deployment?: { id: string; environment: string; url: string; created_on: string }
  }> = []

  for await (const project of projects as any) {
    results.push({
      name: project.name,
      subdomain: project.subdomain ?? null,
      domains: project.domains ?? [],
      source: project.source as { type: string; config?: Record<string, unknown> } | undefined,
      latest_deployment: project.latest_deployment
        ? {
            id: project.latest_deployment.id,
            environment: project.latest_deployment.environment,
            url: project.latest_deployment.url,
            created_on: project.latest_deployment.created_on,
          }
        : undefined,
    })
  }

  return {
    projects: results,
    pagination: {
      note: 'Cloudflare Pages Projects API does not support pagination. All projects are returned.',
      total_count: results.length,
    },
  }
}

/**
 * Get a specific Pages project.
 */
export async function handlePagesProjectGet(config: Config, projectName: string) {
  const client = getCloudflareClient(config)
  const project = await client.pages.projects.get(projectName, { account_id: config.accountId })
  return {
    name: project.name,
    subdomain: project.subdomain ?? null,
    domains: project.domains ?? [],
    source: project.source as { type: string; config?: Record<string, unknown> } | undefined,
    build_config: project.build_config,
    deployment_configs: project.deployment_configs,
    canonical_deployment: project.canonical_deployment
      ? {
          id: project.canonical_deployment.id,
          environment: project.canonical_deployment.environment,
          url: project.canonical_deployment.url,
          created_on: project.canonical_deployment.created_on,
        }
      : undefined,
    latest_deployment: project.latest_deployment
      ? {
          id: project.latest_deployment.id,
          environment: project.latest_deployment.environment,
          url: project.latest_deployment.url,
          created_on: project.latest_deployment.created_on,
        }
      : undefined,
  }
}

/**
 * Create a new Pages project.
 */
export async function handlePagesProjectCreate(
  config: Config,
  params: {
    name: string
    source?: {
      type: 'github'
      config: {
        owner: string
        repo_name: string
        production_branch: string
        pr_comments_enabled?: boolean
        deployments_enabled?: boolean
      }
    }
    build_config?: {
      build_command?: string
      destination_dir?: string
      root_dir?: string
    }
  }
) {
  const client = getCloudflareClient(config)
  const project = await client.pages.projects.create(
    {
      account_id: config.accountId,
      name: params.name,
      // @ts-ignore — SDK types don't include source but the API accepts it
      source: params.source,
      build_config: params.build_config,
    } as any,
    {}
  )
  return {
    name: project.name,
    subdomain: project.subdomain ?? null,
    domains: project.domains ?? [],
    source: project.source as { type: string; config?: Record<string, unknown> } | undefined,
  }
}

/**
 * Edit an existing Pages project.
 */
export async function handlePagesProjectEdit(
  config: Config,
  projectName: string,
  params: {
    source?: {
      type: 'github'
      config: {
        owner: string
        repo_name: string
        production_branch: string
        pr_comments_enabled?: boolean
        deployments_enabled?: boolean
      }
    }
    build_config?: {
      build_command?: string
      destination_dir?: string
      root_dir?: string
    }
  }
) {
  const client = getCloudflareClient(config)
  const project = await client.pages.projects.edit(projectName, {
    account_id: config.accountId,
    // @ts-ignore — SDK types don't include source but the API accepts it
    source: params.source,
    build_config: params.build_config,
  } as any)
  return {
    name: project.name,
    subdomain: project.subdomain ?? null,
    domains: project.domains ?? [],
    source: project.source as { type: string; config?: Record<string, unknown> } | undefined,
    build_config: project.build_config,
  }
}

/**
 * Delete a Pages project.
 */
export async function handlePagesProjectDelete(config: Config, projectName: string) {
  const client = getCloudflareClient(config)
  const result = await client.pages.projects.delete(projectName, { account_id: config.accountId })
  return result
}

/**
 * Purge build cache for a Pages project.
 */
export async function handlePagesProjectPurgeCache(config: Config, projectName: string) {
  const client = getCloudflareClient(config)
  const result = await client.pages.projects.purgeBuildCache(projectName, {
    account_id: config.accountId,
  })
  // purgeBuildCache returns null on 204 No Content
  if (result === null || result === undefined) {
    return { success: true, message: `Build cache purged for project "${projectName}".` }
  }
  return result
}

/**
 * List deployments for a Pages project with pagination.
 */
export async function handlePagesDeploymentsList(
  config: Config,
  projectName: string,
  params: { page?: number; per_page?: number } = {}
) {
  const client = getCloudflareClient(config)
  const page = params.page ?? 1
  const per_page = Math.min(params.per_page ?? 25, 100)

  const deployments = await client.pages.projects.deployments.list(projectName, {
    account_id: config.accountId,
    // @ts-ignore — SDK types don't include per_page but the API accepts it
    per_page,
  })

  const results: Array<{
    id: string
    short_id: string
    environment: string
    url: string
    created_on: string
    modified_on: string
    latest_stage: { name: string; status: string; started_on?: string; ended_on?: string }
    stages: Array<{ name: string; status: string; started_on?: string; ended_on?: string }>
  }> = []

  for await (const d of deployments as any) {
    results.push({
      id: d.id,
      short_id: d.short_id,
      environment: d.environment,
      url: d.url,
      created_on: d.created_on,
      modified_on: d.modified_on,
      latest_stage: {
        name: d.latest_stage?.name ?? '',
        status: d.latest_stage?.status ?? '',
        started_on: d.latest_stage?.started_on,
        ended_on: d.latest_stage?.ended_on,
      },
      stages: d.stages?.map((s: any) => ({
        name: s.name ?? '',
        status: s.status ?? '',
        started_on: s.started_on,
        ended_on: s.ended_on,
      })) ?? [],
    })
  }

  return {
    deployments: results,
    pagination: { page, per_page, total_count: results.length },
  }
}

/**
 * Get a specific deployment.
 */
export async function handlePagesDeploymentGet(
  config: Config,
  projectName: string,
  deploymentId: string
) {
  const client = getCloudflareClient(config)
  const d = await client.pages.projects.deployments.get(projectName, deploymentId, {
    account_id: config.accountId,
  })
  return {
    id: d.id,
    short_id: d.short_id,
    environment: d.environment,
    url: d.url,
    created_on: d.created_on,
    modified_on: d.modified_on,
    latest_stage: {
      name: d.latest_stage?.name ?? '',
      status: d.latest_stage?.status ?? '',
      started_on: d.latest_stage?.started_on,
      ended_on: d.latest_stage?.ended_on,
    },
    stages: d.stages?.map((s: any) => ({
      name: s.name ?? '',
      status: s.status ?? '',
      started_on: s.started_on,
      ended_on: s.ended_on,
    })) ?? [],
  }
}

/**
 * Retry a failed deployment.
 */
export async function handlePagesDeploymentRetry(
  config: Config,
  projectName: string,
  deploymentId: string
) {
  const client = getCloudflareClient(config)
  const d = await client.pages.projects.deployments.retry(projectName, deploymentId, {
    account_id: config.accountId,
    body: {},
  })
  return {
    id: d.id,
    short_id: d.short_id,
    environment: d.environment,
    url: d.url,
    created_on: d.created_on,
    latest_stage: {
      name: d.latest_stage?.name ?? '',
      status: d.latest_stage?.status ?? '',
    },
  }
}

/**
 * Rollback to a previous deployment.
 */
export async function handlePagesDeploymentRollback(
  config: Config,
  projectName: string,
  deploymentId: string
) {
  const client = getCloudflareClient(config)
  const d = await client.pages.projects.deployments.rollback(projectName, deploymentId, {
    account_id: config.accountId,
    body: {},
  })
  return {
    id: d.id,
    short_id: d.short_id,
    environment: d.environment,
    url: d.url,
    created_on: d.created_on,
    latest_stage: {
      name: d.latest_stage?.name ?? '',
      status: d.latest_stage?.status ?? '',
    },
  }
}

/**
 * Discover files in a Pages deployment using multiple strategies.
 * Tries: _routes.json, _headers, sitemap.xml, robots.txt, index.html scraping
 */
export async function handlePagesDeploymentListFiles(
  config: Config,
  projectName: string,
  deploymentId: string
) {
  // Determine base URL
  let baseUrl: string
  if (deploymentId === 'production' || deploymentId === 'latest') {
    const project = await handlePagesProjectGet(config, projectName)
    baseUrl = `https://${project.subdomain || project.name + '.pages.dev'}`
  } else {
    baseUrl = `https://${deploymentId}.${projectName}.pages.dev`
  }

  const discoveredFiles: string[] = []
  const methods: string[] = []

  // Helper to add a file path (normalize relative to absolute)
  function addFile(path: string) {
    if (!path || path.startsWith('#') || path.startsWith('javascript:') || path.startsWith('mailto:') || path.startsWith('tel:')) return
    if (path.startsWith('http://') || path.startsWith('https://')) {
      // External URL — skip unless it's the same origin
      try {
        const urlObj = new URL(path)
        if (urlObj.hostname === new URL(baseUrl).hostname) {
          discoveredFiles.push(urlObj.pathname)
        }
      } catch {
        // ignore invalid URLs
      }
      return
    }
    // Relative path → prepend /
    const normalized = path.startsWith('/') ? path : '/' + path
    discoveredFiles.push(normalized)
  }

  // Strategy 1: Try _routes.json
  try {
    const routesRes = await fetch(new URL('/_routes.json', baseUrl).toString())
    const ct = routesRes.headers.get('content-type') || ''
    if (routesRes.ok && ct.includes('json')) {
      const routes = (await routesRes.json()) as { exclude?: string[]; include?: string[] }
      methods.push('_routes.json')
      if (Array.isArray(routes.exclude)) {
        for (const pattern of routes.exclude) {
          if (typeof pattern === 'string' && pattern.includes('.')) {
            addFile(pattern)
          }
        }
      }
      if (Array.isArray(routes.include)) {
        for (const pattern of routes.include) {
          if (typeof pattern === 'string' && pattern.includes('.')) {
            addFile(pattern)
          }
        }
      }
    }
  } catch {
    // ignore
  }

  // Strategy 2: Try _headers (must be text/plain, not HTML fallback)
  try {
    const headersRes = await fetch(new URL('/_headers', baseUrl).toString())
    const ct = headersRes.headers.get('content-type') || ''
    if (headersRes.ok && ct.includes('text/plain')) {
      const headersText = await headersRes.text()
      methods.push('_headers')
      const lines = headersText.split('\n')
      for (const line of lines) {
        const trimmed = line.trim()
        if (trimmed && !trimmed.startsWith('#') && !trimmed.includes(':')) {
          addFile(trimmed)
        }
      }
    }
  } catch {
    // ignore
  }

  // Strategy 3: Try sitemap.xml (must be XML, not HTML fallback)
  try {
    const sitemapRes = await fetch(new URL('/sitemap.xml', baseUrl).toString())
    const ct = sitemapRes.headers.get('content-type') || ''
    if (sitemapRes.ok && (ct.includes('xml') || ct.includes('text/plain'))) {
      const sitemapText = await sitemapRes.text()
      methods.push('sitemap.xml')
      const urlMatches = sitemapText.matchAll(/<loc>([^<]+)<\/loc>/gi)
      for (const match of urlMatches) {
        addFile(match[1])
      }
    }
  } catch {
    // ignore
  }

  // Strategy 4: Try robots.txt (must be text/plain, not HTML fallback)
  try {
    const robotsRes = await fetch(new URL('/robots.txt', baseUrl).toString())
    const ct = robotsRes.headers.get('content-type') || ''
    if (robotsRes.ok && ct.includes('text/plain')) {
      const robotsText = await robotsRes.text()
      methods.push('robots.txt')
      const sitemapMatch = robotsText.match(/Sitemap:\s*(.+)/i)
      if (sitemapMatch && !methods.includes('sitemap.xml')) {
        try {
          const sitemapUrl = sitemapMatch[1].trim()
          const sitemapRes = await fetch(sitemapUrl)
          const sitemapCt = sitemapRes.headers.get('content-type') || ''
          if (sitemapRes.ok && (sitemapCt.includes('xml') || sitemapCt.includes('text/plain'))) {
            const sitemapText = await sitemapRes.text()
            const urlMatches = sitemapText.matchAll(/<loc>([^<]+)<\/loc>/gi)
            for (const match of urlMatches) {
              addFile(match[1])
            }
          }
        } catch {
          // ignore
        }
      }
    }
  } catch {
    // ignore
  }

  // Strategy 5: Scrape index.html for links
  try {
    const indexRes = await fetch(new URL('/index.html', baseUrl).toString())
    if (indexRes.ok) {
      const html = await indexRes.text()
      methods.push('index.html')
      // Extract href/src attributes
      const hrefMatches = html.matchAll(/(?:href|src)=["']([^"']+)["']/gi)
      for (const match of hrefMatches) {
        addFile(match[1])
      }
    }
  } catch {
    // ignore
  }

  // Deduplicate and sort
  const uniqueFiles = [...new Set(discoveredFiles)].sort()

  return {
    base_url: baseUrl,
    discovery_methods: methods,
    files: uniqueFiles,
    file_count: uniqueFiles.length,
    note:
      uniqueFiles.length > 0
        ? 'Found files via public deployment metadata. Use `pages_deployment_fetch_file` to read any file by path.'
        : 'Automatic file listing not available for this deployment. Try known paths like "/index.html", "/assets/main.js", "/style.css", "/favicon.ico" with `pages_deployment_fetch_file`.',
  }
}

/**
 * Fetch a file from a Pages deployment URL.
 * Uses direct HTTP since Cloudflare API doesn't expose deployment file listings.
 */
export async function handlePagesDeploymentFetchFile(
  config: Config,
  projectName: string,
  deploymentId: string,
  filePath: string
) {
  // Determine base URL: use deployment's own URL if available
  let baseUrl: string
  if (deploymentId === 'production' || deploymentId === 'latest') {
    const project = await handlePagesProjectGet(config, projectName)
    baseUrl = `https://${project.subdomain || project.name + '.pages.dev'}`
  } else {
    // Try to get the deployment's actual URL first
    try {
      const deployment = await handlePagesDeploymentGet(config, projectName, deploymentId)
      if (deployment.url) {
        baseUrl = deployment.url
      } else {
        baseUrl = `https://${deploymentId}.${projectName}.pages.dev`
      }
    } catch {
      baseUrl = `https://${deploymentId}.${projectName}.pages.dev`
    }
  }

  const url = new URL(filePath, baseUrl).toString()
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText} for ${url}`)
  }

  const contentType = response.headers.get('content-type') || 'text/plain'
  const content = await response.text()

  return {
    url,
    contentType,
    content,
    size: content.length,
  }
}

/**
 * List custom domains for a Pages project.
 */
export async function handlePagesProjectDomainsList(config: Config, projectName: string) {
  const client = getCloudflareClient(config)
  const domains = await client.pages.projects.domains.list(projectName, {
    account_id: config.accountId,
  })
  const results: Array<{
    name: string
    status: string
    validation_data?: Record<string, unknown>
  }> = []
  for await (const d of domains as any) {
    results.push({
      name: d.name,
      status: d.status,
      validation_data: d.validation_data,
    })
  }
  return { domains: results, count: results.length }
}

/**
 * Add a custom domain to a Pages project.
 */
export async function handlePagesProjectDomainAdd(
  config: Config,
  projectName: string,
  domainName: string
) {
  const client = getCloudflareClient(config)
  const result = await client.pages.projects.domains.create(
    projectName,
    {
      account_id: config.accountId,
      name: domainName,
    } as any
  )
  return { success: true, domain: result }
}

/**
 * Delete a custom domain from a Pages project.
 */
export async function handlePagesProjectDomainDelete(
  config: Config,
  projectName: string,
  domainName: string
) {
  const client = getCloudflareClient(config)
  await client.pages.projects.domains.delete(projectName, domainName, {
    account_id: config.accountId,
  })
  return { success: true, message: `Domain "${domainName}" removed from project "${projectName}".` }
}

/**
 * Fetch deployment build logs.
 */
export async function handlePagesDeploymentLogsGet(
  config: Config,
  projectName: string,
  deploymentId: string
) {
  const client = getCloudflareClient(config)
  const logs = await client.pages.projects.deployments.history.logs.get(
    projectName,
    deploymentId,
    {
      account_id: config.accountId,
    }
  )
  return {
    deployment_id: deploymentId,
    // @ts-ignore
    logs: logs.data ?? [],
    // @ts-ignore
    total: logs.total ?? 0,
  }
}

/**
 * List environment variables for a Pages project.
 */
export async function handlePagesEnvVarsList(config: Config, projectName: string) {
  const client = getCloudflareClient(config)
  const project = await client.pages.projects.get(projectName, { account_id: config.accountId })
  const production = (project as any).deployment_configs?.production?.env_vars ?? {}
  const preview = (project as any).deployment_configs?.preview?.env_vars ?? {}
  const prodVars = Object.entries(production).map(([key, value]: [string, any]) => ({
    key,
    value: value.value,
    type: value.type,
  }))
  const previewVars = Object.entries(preview).map(([key, value]: [string, any]) => ({
    key,
    value: value.value,
    type: value.type,
  }))
  return {
    production: prodVars,
    preview: previewVars,
  }
}

/**
 * Set an environment variable for a Pages project.
 */
export async function handlePagesEnvVarSet(
  config: Config,
  projectName: string,
  env: 'production' | 'preview',
  key: string,
  value: string,
  secret: boolean = false
) {
  const client = getCloudflareClient(config)
  const project = await client.pages.projects.get(projectName, { account_id: config.accountId })
  const existing = (project as any).deployment_configs ?? {}
  const envVars = { ...(existing[env]?.env_vars ?? {}) }
  envVars[key] = { type: secret ? 'secret_text' : 'plain_text', value }
  await client.pages.projects.edit(projectName, {
    account_id: config.accountId,
    deployment_configs: {
      ...existing,
      [env]: { ...(existing[env] ?? {}), env_vars: envVars },
    },
  } as any)
  return { success: true, message: `Environment variable "${key}" set for ${env}.` }
}

/**
 * Delete an environment variable from a Pages project.
 */
export async function handlePagesEnvVarDelete(
  config: Config,
  projectName: string,
  env: 'production' | 'preview',
  key: string
) {
  const client = getCloudflareClient(config)
  const project = await client.pages.projects.get(projectName, { account_id: config.accountId })
  const existing = (project as any).deployment_configs ?? {}
  const envVars = { ...(existing[env]?.env_vars ?? {}) }
  delete envVars[key]
  await client.pages.projects.edit(projectName, {
    account_id: config.accountId,
    deployment_configs: {
      ...existing,
      [env]: { ...(existing[env] ?? {}), env_vars: envVars },
    },
  } as any)
  return { success: true, message: `Environment variable "${key}" deleted from ${env}.` }
}

/**
 * Bulk set environment variables for a Pages project.
 * vars is an object mapping keys to { value: string, secret?: boolean }.
 */
export async function handlePagesEnvVarsBulkSet(
  config: Config,
  projectName: string,
  env: 'production' | 'preview',
  vars: Record<string, { value: string; secret?: boolean }>
) {
  const client = getCloudflareClient(config)
  const project = await client.pages.projects.get(projectName, { account_id: config.accountId })
  const existing = (project as any).deployment_configs ?? {}
  const envVars = { ...(existing[env]?.env_vars ?? {}) }
  const updatedKeys: string[] = []
  for (const [key, { value, secret }] of Object.entries(vars)) {
    envVars[key] = { type: secret ? 'secret_text' : 'plain_text', value }
    updatedKeys.push(key)
  }
  await client.pages.projects.edit(projectName, {
    account_id: config.accountId,
    deployment_configs: {
      ...existing,
      [env]: { ...(existing[env] ?? {}), env_vars: envVars },
    },
  } as any)
  return { success: true, message: `Set ${updatedKeys.length} environment variable(s) for ${env}: ${updatedKeys.join(', ')}.` }
}

/**
 * Copy environment variables from one environment to another.
 */
export async function handlePagesEnvVarsCopy(
  config: Config,
  projectName: string,
  fromEnv: 'production' | 'preview',
  toEnv: 'production' | 'preview',
  keys?: string[]
) {
  const client = getCloudflareClient(config)
  const project = await client.pages.projects.get(projectName, { account_id: config.accountId })
  const existing = (project as any).deployment_configs ?? {}
  const fromVars = { ...(existing[fromEnv]?.env_vars ?? {}) }
  const toVars = { ...(existing[toEnv]?.env_vars ?? {}) }
  const sourceKeys = keys ?? Object.keys(fromVars)
  const copiedKeys: string[] = []
  const skippedKeys: string[] = []
  for (const key of sourceKeys) {
    if (fromVars[key]) {
      toVars[key] = fromVars[key]
      copiedKeys.push(key)
    } else {
      skippedKeys.push(key)
    }
  }
  await client.pages.projects.edit(projectName, {
    account_id: config.accountId,
    deployment_configs: {
      ...existing,
      [toEnv]: { ...(existing[toEnv] ?? {}), env_vars: toVars },
    },
  } as any)
  return {
    success: true,
    copied_keys: copiedKeys,
    skipped_keys: skippedKeys,
    message: `Copied ${copiedKeys.length} variable(s) from ${fromEnv} to ${toEnv}. Skipped: ${skippedKeys.length}.`,
  }
}
