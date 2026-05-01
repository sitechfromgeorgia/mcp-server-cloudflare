import type { Cloudflare } from 'cloudflare'

/**
 * Get a Pages project with its deployment configs (includes env_vars)
 */
export async function handlePagesProjectGet({
	client,
	projectName,
	accountId,
}: {
	client: Cloudflare
	projectName: string
	accountId: string
}): Promise<Cloudflare.Pages.Projects.Project> {
	return await client.pages.projects.get(projectName, {
		account_id: accountId,
	})
}

/**
 * List environment variables for a Pages project environment
 */
export async function handlePagesEnvVarsList({
	client,
	projectName,
	environment,
	accountId,
}: {
	client: Cloudflare
	projectName: string
	environment: 'preview' | 'production'
	accountId: string
}): Promise<
	Array<{
		name: string
		type: 'plain_text' | 'secret_text'
		value?: string
	}>
> {
	const project = await handlePagesProjectGet({ client, projectName, accountId })
	const envVars =
		environment === 'preview'
			? project.deployment_configs?.preview?.env_vars
			: project.deployment_configs?.production?.env_vars

	if (!envVars) {
		return []
	}

	return Object.entries(envVars)
		.filter(([, value]) => value !== null && value !== undefined)
		.map(([name, value]) => ({
			name,
			type: value!.type,
			// Secret values may be redacted by the API; plain_text values are usually returned
			...(value!.type === 'plain_text' ? { value: (value as { value: string }).value } : {}),
		}))
}

/**
 * Get a specific environment variable for a Pages project
 */
export async function handlePagesEnvVarGet({
	client,
	projectName,
	environment,
	varName,
	accountId,
}: {
	client: Cloudflare
	projectName: string
	environment: 'preview' | 'production'
	varName: string
	accountId: string
}): Promise<
	| { name: string; type: 'plain_text' | 'secret_text'; value?: string }
	| { message: string }
> {
	const project = await handlePagesProjectGet({ client, projectName, accountId })
	const envVars =
		environment === 'preview'
			? project.deployment_configs?.preview?.env_vars
			: project.deployment_configs?.production?.env_vars

	const envVar = envVars?.[varName]
	if (!envVar || envVar === null) {
		return { message: `Environment variable '${varName}' not found in ${environment} environment` }
	}

	return {
		name: varName,
		type: envVar.type,
		...(envVar.type === 'plain_text' ? { value: (envVar as { value: string }).value } : {}),
	}
}

/**
 * Set or update an environment variable for a Pages project
 */
export async function handlePagesEnvVarPut({
	client,
	projectName,
	environment,
	varName,
	varValue,
	varType,
	accountId,
}: {
	client: Cloudflare
	projectName: string
	environment: 'preview' | 'production'
	varName: string
	varValue: string
	varType: 'plain_text' | 'secret_text'
	accountId: string
}): Promise<Cloudflare.Pages.Projects.Project> {
	const envVarEntry =
		varType === 'plain_text'
			? ({ type: 'plain_text' as const, value: varValue })
			: ({ type: 'secret_text' as const, value: varValue })

	return await client.pages.projects.edit(projectName, {
		account_id: accountId,
		deployment_configs: {
			[environment]: {
				env_vars: {
					[varName]: envVarEntry,
				},
			},
		},
	})
}

/**
 * Delete an environment variable from a Pages project
 */
export async function handlePagesEnvVarDelete({
	client,
	projectName,
	environment,
	varName,
	accountId,
}: {
	client: Cloudflare
	projectName: string
	environment: 'preview' | 'production'
	varName: string
	accountId: string
}): Promise<Cloudflare.Pages.Projects.Project> {
	return await client.pages.projects.edit(projectName, {
		account_id: accountId,
		deployment_configs: {
			[environment]: {
				env_vars: {
					[varName]: null,
				},
			},
		},
	})
}
