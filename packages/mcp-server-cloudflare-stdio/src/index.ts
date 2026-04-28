#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { loadConfig } from './config.js'
import { registerPagesTools } from './tools/pages.tools.js'

async function main() {
  const config = loadConfig()

  const mcpServer = new McpServer({
    name: 'cloudflare-pages-mcp',
    version: '1.0.0',
  })

  // Register all Pages tools
  registerPagesTools(mcpServer, config)

  // Also register a simple health/ping tool
  mcpServer.tool(
    'cloudflare_account_info',
    'Show the current Cloudflare account ID and API token status.',
    {},
    {
      title: 'Account Info',
      readOnlyHint: true,
      destructiveHint: false,
    },
    async () => {
      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify(
              {
                account_id: config.accountId,
                api_token_configured: true,
                api_token_prefix: config.apiToken.slice(0, 8) + '...',
              },
              null,
              2
            ),
          },
        ],
      }
    }
  )

  // Connect stdio transport
  const transport = new StdioServerTransport()
  await mcpServer.connect(transport)

  // Keep the process alive
  await new Promise(() => {})
}

main().catch((err) => {
  console.error('Fatal error starting MCP server:', err)
  process.exit(1)
})
