import {
	handlePagesEnvVarDelete,
	handlePagesEnvVarGet,
	handlePagesEnvVarPut,
	handlePagesEnvVarsList,
} from '../api/pages_env_vars.api'
import { getCloudflareClient } from '../cloudflare-api'
import { MISSING_ACCOUNT_ID_RESPONSE } from '../constants'
import { getProps } from '../get-props'
import {
	PagesEnvVarNameSchema,
	PagesEnvVarTypeSchema,
	PagesEnvVarValueSchema,
	PagesEnvironmentSchema,
	PagesProjectNameSchema,
} from '../types/pages_env_vars.types'

import type { CloudflareMcpAgent } from '../types/cloudflare-mcp-agent.types'

export const PAGES_ENV_VAR_TOOLS = {
	pages_env_vars_list: 'pages_env_vars_list',
	pages_env_var_get: 'pages_env_var_get',
	pages_env_var_put: 'pages_env_var_put',
	pages_env_var_delete: 'pages_env_var_delete',
}

export function registerPagesEnvVarTools(agent: CloudflareMcpAgent) {
	/**
	 * Tool to list all environment variables for a Pages project.
	 */
	agent.server.tool(
		PAGES_ENV_VAR_TOOLS.pages_env_vars_list,
		`List all environment variables for a Cloudflare Pages project in a specific environment (preview or production).

Use this tool when a user asks to see env vars, environment variables, secrets, or config for a Pages project.
Returns a list of variable names and types. Secret values are typically redacted for security.

Requires the project_name and environment parameters.`,
		{
			project_name: PagesProjectNameSchema,
			environment: PagesEnvironmentSchema,
		},
		{
			title: 'List Pages environment variables',
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
			},
		},
		async ({ project_name, environment }) => {
			const account_id = await agent.getActiveAccountId()
			if (!account_id) {
				return MISSING_ACCOUNT_ID_RESPONSE
			}
			try {
				const props = getProps(agent)
				const client = getCloudflareClient(props.accessToken)
				const envVars = await handlePagesEnvVarsList({
					client,
					projectName: project_name,
					environment,
					accountId: account_id,
				})
				return {
					content: [
						{
							type: 'text',
							text: JSON.stringify({
								environment,
								variables: envVars,
								count: envVars.length,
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
							text: `Error listing Pages environment variables: ${error instanceof Error ? error.message : String(error)}`,
						},
					],
				}
			}
		}
	)

	/**
	 * Tool to get a specific environment variable for a Pages project.
	 */
	agent.server.tool(
		PAGES_ENV_VAR_TOOLS.pages_env_var_get,
		`Get details of a specific environment variable for a Cloudflare Pages project.

Use this tool when a user asks about a single env var by name for a Pages project.
Returns the variable name, type, and value (for plain_text only; secret_text values are redacted).`,
		{
			project_name: PagesProjectNameSchema,
			environment: PagesEnvironmentSchema,
			var_name: PagesEnvVarNameSchema,
		},
		{
			title: 'Get Pages environment variable',
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
			},
		},
		async ({ project_name, environment, var_name }) => {
			const account_id = await agent.getActiveAccountId()
			if (!account_id) {
				return MISSING_ACCOUNT_ID_RESPONSE
			}
			try {
				const props = getProps(agent)
				const client = getCloudflareClient(props.accessToken)
				const result = await handlePagesEnvVarGet({
					client,
					projectName: project_name,
					environment,
					varName: var_name,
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
							text: `Error getting Pages environment variable: ${error instanceof Error ? error.message : String(error)}`,
						},
					],
				}
			}
		}
	)

	/**
	 * Tool to set or update an environment variable for a Pages project.
	 */
	agent.server.tool(
		PAGES_ENV_VAR_TOOLS.pages_env_var_put,
		`Set or update an environment variable on a Cloudflare Pages project.

Use this tool when a user asks to add, create, update, or change an env var for a Pages project.
Works for both preview and production environments.
You can create either a plain_text (visible) or secret_text (encrypted) variable.
Requires the project_name, environment, var_name, var_value, and var_type parameters.`,
		{
			project_name: PagesProjectNameSchema,
			environment: PagesEnvironmentSchema,
			var_name: PagesEnvVarNameSchema,
			var_value: PagesEnvVarValueSchema,
			var_type: PagesEnvVarTypeSchema,
		},
		{
			title: 'Set Pages environment variable',
			annotations: {
				readOnlyHint: false,
				destructiveHint: false,
			},
		},
		async ({ project_name, environment, var_name, var_value, var_type }) => {
			const account_id = await agent.getActiveAccountId()
			if (!account_id) {
				return MISSING_ACCOUNT_ID_RESPONSE
			}
			try {
				const props = getProps(agent)
				const client = getCloudflareClient(props.accessToken)
				const result = await handlePagesEnvVarPut({
					client,
					projectName: project_name,
					environment,
					varName: var_name,
					varValue: var_value,
					varType: var_type,
					accountId: account_id,
				})
				return {
					content: [
						{
							type: 'text',
							text: JSON.stringify({
								success: true,
								project_name: result.name,
								environment,
								var_name,
								var_type,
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
							text: `Error setting Pages environment variable: ${error instanceof Error ? error.message : String(error)}`,
						},
					],
				}
			}
		}
	)

	/**
	 * Tool to delete an environment variable from a Pages project.
	 */
	agent.server.tool(
		PAGES_ENV_VAR_TOOLS.pages_env_var_delete,
		`Delete an environment variable from a Cloudflare Pages project.

Use this tool when a user asks to remove or delete an env var from a Pages project.
This action is destructive and cannot be undone.
Works for both preview and production environments.
Requires the project_name, environment, and var_name parameters.`,
		{
			project_name: PagesProjectNameSchema,
			environment: PagesEnvironmentSchema,
			var_name: PagesEnvVarNameSchema,
		},
		{
			title: 'Delete Pages environment variable',
			annotations: {
				readOnlyHint: false,
				destructiveHint: true,
			},
		},
		async ({ project_name, environment, var_name }) => {
			const account_id = await agent.getActiveAccountId()
			if (!account_id) {
				return MISSING_ACCOUNT_ID_RESPONSE
			}
			try {
				const props = getProps(agent)
				const client = getCloudflareClient(props.accessToken)
				await handlePagesEnvVarDelete({
					client,
					projectName: project_name,
					environment,
					varName: var_name,
					accountId: account_id,
				})
				return {
					content: [
						{
							type: 'text',
							text: JSON.stringify({
								success: true,
								environment,
								var_name,
								message: `Environment variable '${var_name}' deleted from ${environment} environment`,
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
							text: `Error deleting Pages environment variable: ${error instanceof Error ? error.message : String(error)}`,
						},
					],
				}
			}
		}
	)
}
