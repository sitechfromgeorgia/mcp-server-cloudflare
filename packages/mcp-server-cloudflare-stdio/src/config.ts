import 'dotenv/config'

/**
 * Configuration loaded from environment variables.
 */
export interface Config {
  apiToken: string
  accountId: string
}

export function loadConfig(): Config {
  const apiToken = process.env.CLOUDFLARE_API_TOKEN
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID

  if (!apiToken) {
    throw new Error(
      'CLOUDFLARE_API_TOKEN environment variable is required. ' +
        'Create an API token at https://dash.cloudflare.com/profile/api-tokens with Zone:Read and Page Rules:Edit permissions.'
    )
  }

  if (!accountId) {
    throw new Error(
      'CLOUDFLARE_ACCOUNT_ID environment variable is required. ' +
        'Find your Account ID at https://dash.cloudflare.com/ -> right sidebar.'
    )
  }

  return { apiToken, accountId }
}
