import { getCloudflareClient } from './client.js'
import type { Config } from '../config.js'

/**
 * List all Pages projects for an account.
 */
export async function handlePagesProjectsList(config: Config) {
  const client = getCloudflareClient(config)
  const projects = await client.pages.projects.list({ account_id: config.accountId })
  const results: Array<{
    name: string
    subdomain: string | null
    domains: string[]
    source?: { type: string; config?: Record<string, unknown> }
    latest_deployment?: { id: string; environment: string; url: string; created_on: string }
  }> = []

  for await (const project of projects) {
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

  return results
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
      source: params.source,
      build_config: params.build_config,
    },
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
    source: params.source,
    build_config: params.build_config,
  })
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
  return result
}

/**
 * List deployments for a Pages project.
 */
export async function handlePagesDeploymentsList(config: Config, projectName: string) {
  const client = getCloudflareClient(config)
  const deployments = await client.pages.projects.deployments.list(projectName, {
    account_id: config.accountId,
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

  for await (const d of deployments) {
    results.push({
      id: d.id,
      short_id: d.short_id,
      environment: d.environment,
      url: d.url,
      created_on: d.created_on,
      modified_on: d.modified_on,
      latest_stage: {
        name: d.latest_stage.name,
        status: d.latest_stage.status,
        started_on: d.latest_stage.started_on,
        ended_on: d.latest_stage.ended_on,
      },
      stages: d.stages.map((s) => ({
        name: s.name,
        status: s.status,
        started_on: s.started_on,
        ended_on: s.ended_on,
      })),
    })
  }

  return results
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
      name: d.latest_stage.name,
      status: d.latest_stage.status,
      started_on: d.latest_stage.started_on,
      ended_on: d.latest_stage.ended_on,
    },
    stages: d.stages.map((s) => ({
      name: s.name,
      status: s.status,
      started_on: s.started_on,
      ended_on: s.ended_on,
    })),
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
      name: d.latest_stage.name,
      status: d.latest_stage.status,
    },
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
  // Determine URL: use deployment preview URL or production URL
  let baseUrl: string
  if (deploymentId === 'production' || deploymentId === 'latest') {
    const project = await handlePagesProjectGet(config, projectName)
    baseUrl = `https://${project.subdomain || project.name + '.pages.dev'}`
  } else {
    baseUrl = `https://${deploymentId}.${projectName}.pages.dev`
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
