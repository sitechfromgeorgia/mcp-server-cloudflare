import {
	handleWorkerSecretDelete,
	handleWorkerSecretGet,
	handleWorkerSecretPut,
	handleWorkerSecretsList,
} from '../api/worker_secrets.api'
import { getCloudflareClient } from '../cloudflare-api'
import { MISSING_ACCOUNT_ID_RESPONSE } from '../constants'
import { getProps } from '../get-props'
import { WorkerScriptNameSchema, WorkerSecretNameSchema, WorkerSecretValueSchema } from '../types/worker_secrets.types'

import type { CloudflareMcpAgent } from '../types/cloudflare-mcp-agent.types'

export const WORKER_SECRET_TOOLS = {
	worker_secrets_list: 'worker_secrets_list',
	worker_secret_get: 'worker_secret_get',
	worker_secret_put: 'worker_secret_put',
	worker_secret_delete: 'worker_secret_delete',
}

export function registerWorkerSecretsTools(agent: CloudflareMcpAgent) {
	/**
	 * Tool to list all secrets for a Worker.
	 */
	agent.server.tool(
		WORKER_SECRET_TOOLS.worker_secrets_list,
		`List all secrets bound to a Cloudflare Worker script.

Use this tool when a user asks to see secrets, environment variables, or hidden values for a Worker.
Returns a list of secret names. Secret values are never returned for security reasons.

Requires the script_name parameter.`,
		{
			script_name: WorkerScriptNameSchema,
		},
		{
			title: 'List Worker secrets',
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
			},
		},
		async ({ script_name }) => {
			const account_id = await agent.getActiveAccountId()
			if (!account_id) {
				return MISSING_ACCOUNT_ID_RESPONSE
			}
			try {
				const props = getProps(agent)
				const client = getCloudflareClient(props.accessToken)
				const secrets = await handleWorkerSecretsList({
					client,
					scriptName: script_name,
					accountId: account_id,
				})
				return {
					content: [
						{
							type: 'text',
							text: JSON.stringify({
								secrets,
								count: secrets.length,
							}),
						},
					],
				}
			} catch (error) {
				agent.server.recordError(error)
				return {
					content: [
						{
							type: 'text',
							text: `Error listing worker secrets: ${error instanceof Error ? error.message : String(error)}`,
						},
					],
				}
			}
		}
	)

	/**
	 * Tool to get a specific secret for a Worker.
	 */
	agent.server.tool(
		WORKER_SECRET_TOOLS.worker_secret_get,
		`Get details of a specific secret bound to a Cloudflare Worker script.

Use this tool when a user asks about a single secret by name.
Returns the secret name and type. Secret values are never returned for security reasons.`,
		{
			script_name: WorkerScriptNameSchema,
			secret_name: WorkerSecretNameSchema,
		},
		{
			title: 'Get Worker secret',
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
			},
		},
		async ({ script_name, secret_name }) => {
			const account_id = await agent.getActiveAccountId()
			if (!account_id) {
				return MISSING_ACCOUNT_ID_RESPONSE
			}
			try {
				const props = getProps(agent)
				const client = getCloudflareClient(props.accessToken)
				const secret = await handleWorkerSecretGet({
					client,
					scriptName: script_name,
					secretName: secret_name,
					accountId: account_id,
				})
				return {
					content: [
						{
							type: 'text',
							text: JSON.stringify(secret),
						},
					],
				}
			} catch (error) {
				agent.server.recordError(error)
				return {
					content: [
						{
							type: 'text',
							text: `Error getting worker secret: ${error instanceof Error ? error.message : String(error)}`,
						},
					],
				}
			}
		}
	)

	/**
	 * Tool to set or update a secret for a Worker.
	 */
	agent.server.tool(
		WORKER_SECRET_TOOLS.worker_secret_put,
		`Set or update a secret on a Cloudflare Worker script.

Use this tool when a user asks to add, create, update, or change a secret/environment variable for a Worker.
This encrypts the value and binds it to the Worker.
Requires the script_name, secret_name, and secret_value parameters.`,
		{
			script_name: WorkerScriptNameSchema,
			secret_name: WorkerSecretNameSchema,
			secret_value: WorkerSecretValueSchema,
		},
		{
			title: 'Set Worker secret',
			annotations: {
				readOnlyHint: false,
				destructiveHint: false,
			},
		},
		async ({ script_name, secret_name, secret_value }) => {
			const account_id = await agent.getActiveAccountId()
			if (!account_id) {
				return MISSING_ACCOUNT_ID_RESPONSE
			}
			try {
				const props = getProps(agent)
				const client = getCloudflareClient(props.accessToken)
				const result = await handleWorkerSecretPut({
					client,
					scriptName: script_name,
					secretName: secret_name,
					secretValue: secret_value,
					accountId: account_id,
				})
				return {
					content: [
						{
							type: 'text',
							text: JSON.stringify(result),
						},
					],
				}
			} catch (error) {
				agent.server.recordError(error)
				return {
					content: [
						{
							type: 'text',
							text: `Error setting worker secret: ${error instanceof Error ? error.message : String(error)}`,
						},
					],
				}
			}
		}
	)

	/**
	 * Tool to delete a secret from a Worker.
	 */
	agent.server.tool(
		WORKER_SECRET_TOOLS.worker_secret_delete,
		`Delete a secret from a Cloudflare Worker script.

Use this tool when a user asks to remove or delete a secret/environment variable from a Worker.
This action is destructive and cannot be undone.
Requires the script_name and secret_name parameters.`,
		{
			script_name: WorkerScriptNameSchema,
			secret_name: WorkerSecretNameSchema,
		},
		{
			title: 'Delete Worker secret',
			annotations: {
				readOnlyHint: false,
				destructiveHint: true,
			},
		},
		async ({ script_name, secret_name }) => {
			const account_id = await agent.getActiveAccountId()
			if (!account_id) {
				return MISSING_ACCOUNT_ID_RESPONSE
			}
			try {
				const props = getProps(agent)
				const client = getCloudflareClient(props.accessToken)
				const result = await handleWorkerSecretDelete({
					client,
					scriptName: script_name,
					secretName: secret_name,
					accountId: account_id,
				})
				return {
					content: [
						{
							type: 'text',
							text: JSON.stringify(result ?? { success: true }),
						},
					],
				}
			} catch (error) {
				agent.server.recordError(error)
				return {
					content: [
						{
							type: 'text',
							text: `Error deleting worker secret: ${error instanceof Error ? error.message : String(error)}`,
						},
					],
				}
			}
		}
	)
}
