/**
 * Integration test for all Cloudflare MCP tools.
 * Run with: npx tsx src/test/tools.test.ts
 */
import { loadConfig } from '../config.js'
import {
  handlePagesProjectsList,
  handlePagesProjectGet,
  handlePagesProjectPurgeCache,
  handlePagesDeploymentsList,
  handlePagesDeploymentGet,
  handlePagesDeploymentListFiles,
  handlePagesDeploymentFetchFile,
  handlePagesProjectDomainsList,
  handlePagesDeploymentLogsGet,
  handlePagesEnvVarsList,
  handlePagesEnvVarSet,
  handlePagesEnvVarDelete,
  handlePagesEnvVarsBulkSet,
  handlePagesEnvVarsCopy,
} from '../api/pages.api.js'

const config = loadConfig()
const TEST_PROJECT = 'sitech-website'

// Simple test runner
let passed = 0
let failed = 0

async function test(name: string, fn: () => Promise<any>) {
  try {
    const result = await fn()
    console.log(`  ✅ ${name}`)
    if (result && typeof result === 'object') {
      const summary = JSON.stringify(result).slice(0, 200)
      console.log(`     → ${summary}${summary.length >= 200 ? '...' : ''}`)
    }
    passed++
  } catch (e: any) {
    console.log(`  ❌ ${name}`)
    console.log(`     → ${e.message || e}`)
    failed++
  }
}

async function runTests() {
  console.log('\n🚀 Cloudflare MCP Server Integration Tests\n')
  console.log(`Account ID: ${config.accountId}`)
  console.log(`Test Project: ${TEST_PROJECT}\n`)

  // ─── 1. Account ─────────────────────────────────────
  console.log('📋 Account')
  await test('Account info (inline)', async () => {
    return {
      account_id: config.accountId,
      api_token_configured: !!config.apiToken,
      api_token_prefix: config.apiToken.slice(0, 8) + '...',
    }
  })

  // ─── 2. Projects ────────────────────────────────────
  console.log('\n📁 Projects')

  await test('List projects', async () => {
    const result = await handlePagesProjectsList(config)
    if (!Array.isArray(result.projects)) throw new Error('Expected array')
    const hasTestProject = result.projects.some((p: any) => p.name === TEST_PROJECT)
    if (!hasTestProject) throw new Error(`Project "${TEST_PROJECT}" not found`)
    return { total: result.projects.length, has_test_project: hasTestProject }
  })

  await test('Get project', async () => {
    const result = await handlePagesProjectGet(config, TEST_PROJECT)
    if (!result.name) throw new Error('Missing project name')
    return { name: result.name, subdomain: result.subdomain }
  })

  await test('Purge cache', async () => {
    const result = await handlePagesProjectPurgeCache(config, TEST_PROJECT)
    if (!result.success) throw new Error('Purge failed')
    return result
  })

  // ─── 3. Deployments ─────────────────────────────────
  console.log('\n🚀 Deployments')

  let latestDeploymentId: string

  await test('List deployments (with pagination)', async () => {
    const result = await handlePagesDeploymentsList(config, TEST_PROJECT, { page: 1, per_page: 5 })
    if (!Array.isArray(result.deployments)) throw new Error('Expected array')
    if (result.deployments.length === 0) throw new Error('No deployments found')
    latestDeploymentId = result.deployments[0].id
    return {
      total: result.deployments.length,
      latest_id: latestDeploymentId.slice(0, 12) + '...',
      pagination: result.pagination,
    }
  })

  await test('Get deployment', async () => {
    if (!latestDeploymentId) throw new Error('No deployment ID from previous test')
    const result = await handlePagesDeploymentGet(config, TEST_PROJECT, latestDeploymentId)
    if (!result.id) throw new Error('Missing deployment ID')
    return { id: result.id.slice(0, 12) + '...', environment: result.environment }
  })

  // ─── 4. Files ───────────────────────────────────────
  console.log('\n📄 Files')

  await test('List deployment files', async () => {
    if (!latestDeploymentId) throw new Error('No deployment ID')
    const result = await handlePagesDeploymentListFiles(config, TEST_PROJECT, latestDeploymentId)
    if (!Array.isArray(result.files)) throw new Error('Expected files array')
    return { file_count: result.files.length, strategies_used: result.strategies }
  })

  await test('Fetch file from deployment', async () => {
    if (!latestDeploymentId) throw new Error('No deployment ID')
    const result = await handlePagesDeploymentFetchFile(config, TEST_PROJECT, latestDeploymentId, '/index.html')
    if (!result.content) throw new Error('No content returned')
    return { content_length: result.content.length, content_type: result.content_type }
  })

  // ─── 5. Domains ─────────────────────────────────────
  console.log('\n🌐 Domains')

  await test('List domains', async () => {
    const result = await handlePagesProjectDomainsList(config, TEST_PROJECT)
    if (!Array.isArray(result.domains)) throw new Error('Expected domains array')
    return { domain_count: result.domains.length }
  })

  // ─── 6. Logs ────────────────────────────────────────
  console.log('\n📝 Logs')

  await test('Get deployment logs', async () => {
    if (!latestDeploymentId) throw new Error('No deployment ID')
    const result = await handlePagesDeploymentLogsGet(config, TEST_PROJECT, latestDeploymentId)
    return { total_lines: result.total, has_logs: Array.isArray(result.logs) }
  })

  // ─── 7. Environment Variables ───────────────────────
  console.log('\n🔐 Environment Variables')

  // First, list current vars
  let initialVars: any
  await test('List env vars', async () => {
    const result = await handlePagesEnvVarsList(config, TEST_PROJECT)
    initialVars = result
    return {
      production_count: result.production.length,
      preview_count: result.preview.length,
    }
  })

  // Set a single var
  await test('Set env var (create)', async () => {
    const result = await handlePagesEnvVarSet(config, TEST_PROJECT, 'preview', 'MCP_TEST_SINGLE', 'hello-world')
    if (!result.success) throw new Error('Set failed')
    return result
  })

  // Update the same var
  await test('Set env var (update)', async () => {
    const result = await handlePagesEnvVarSet(config, TEST_PROJECT, 'preview', 'MCP_TEST_SINGLE', 'updated-value')
    if (!result.success) throw new Error('Update failed')
    return result
  })

  // Bulk set
  await test('Bulk set env vars', async () => {
    const result = await handlePagesEnvVarsBulkSet(config, TEST_PROJECT, 'preview', {
      MCP_TEST_BULK_1: { value: 'bulk-value-1', secret: false },
      MCP_TEST_BULK_2: { value: 'bulk-value-2', secret: true },
    })
    if (!result.success) throw new Error('Bulk set failed')
    return result
  })

  // Copy from preview to production
  await test('Copy env vars (preview → production)', async () => {
    const result = await handlePagesEnvVarsCopy(
      config,
      TEST_PROJECT,
      'preview',
      'production',
      ['MCP_TEST_SINGLE', 'MCP_TEST_BULK_1']
    )
    if (!result.success) throw new Error('Copy failed')
    return { copied: result.copied_keys, skipped: result.skipped_keys }
  })

  // Verify copy worked
  await test('Verify copied vars exist in production', async () => {
    const result = await handlePagesEnvVarsList(config, TEST_PROJECT)
    const prodKeys = result.production.map((v: any) => v.key)
    const hasSingle = prodKeys.includes('MCP_TEST_SINGLE')
    const hasBulk1 = prodKeys.includes('MCP_TEST_BULK_1')
    if (!hasSingle || !hasBulk1) throw new Error(`Missing vars in production: single=${hasSingle}, bulk1=${hasBulk1}`)
    return { production_keys: prodKeys.filter((k: string) => k.startsWith('MCP_TEST_')) }
  })

  // Cleanup: delete all test vars
  console.log('\n🧹 Cleanup')

  await test('Delete MCP_TEST_SINGLE from preview', async () => {
    const result = await handlePagesEnvVarDelete(config, TEST_PROJECT, 'preview', 'MCP_TEST_SINGLE')
    if (!result.success) throw new Error('Delete failed')
    return result
  })

  await test('Delete MCP_TEST_BULK_1 from preview', async () => {
    const result = await handlePagesEnvVarDelete(config, TEST_PROJECT, 'preview', 'MCP_TEST_BULK_1')
    if (!result.success) throw new Error('Delete failed')
    return result
  })

  await test('Delete MCP_TEST_BULK_2 from preview', async () => {
    const result = await handlePagesEnvVarDelete(config, TEST_PROJECT, 'preview', 'MCP_TEST_BULK_2')
    if (!result.success) throw new Error('Delete failed')
    return result
  })

  await test('Delete MCP_TEST_SINGLE from production', async () => {
    const result = await handlePagesEnvVarDelete(config, TEST_PROJECT, 'production', 'MCP_TEST_SINGLE')
    if (!result.success) throw new Error('Delete failed')
    return result
  })

  await test('Delete MCP_TEST_BULK_1 from production', async () => {
    const result = await handlePagesEnvVarDelete(config, TEST_PROJECT, 'production', 'MCP_TEST_BULK_1')
    if (!result.success) throw new Error('Delete failed')
    return result
  })

  // ─── Summary ────────────────────────────────────────
  console.log('\n' + '═'.repeat(50))
  console.log(`  Results: ${passed} passed, ${failed} failed`)
  console.log('═'.repeat(50) + '\n')

  if (failed > 0) {
    process.exit(1)
  }
}

runTests().catch((err) => {
  console.error('Fatal error:', err)
  process.exit(1)
})
