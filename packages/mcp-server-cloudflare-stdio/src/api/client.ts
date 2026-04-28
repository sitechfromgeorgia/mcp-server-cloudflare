import { Cloudflare } from 'cloudflare'
import type { Config } from '../config.js'

export function getCloudflareClient(config: Config): Cloudflare {
  return new Cloudflare({ apiToken: config.apiToken })
}
