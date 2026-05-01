import type { Cloudflare } from 'cloudflare'

/**
 * List all secrets for a Worker script
 */
export async function handleWorkerSecretsList({
	client,
	scriptName,
	accountId,
}: {
	client: Cloudflare
	scriptName: string
	accountId: string
}): Promise<Cloudflare.Workers.Scripts.Secrets.SecretListResponse[]> {
	const secrets = await client.workers.scripts.secrets.list(scriptName, {
		account_id: accountId,
	})
	return secrets.getPaginatedItems()
}

/**
 * Get a specific secret for a Worker script
 */
export async function handleWorkerSecretGet({
	client,
	scriptName,
	secretName,
	accountId,
}: {
	client: Cloudflare
	scriptName: string
	secretName: string
	accountId: string
}): Promise<Cloudflare.Workers.Scripts.Secrets.SecretGetResponse> {
	return await client.workers.scripts.secrets.get(scriptName, secretName, {
		account_id: accountId,
	})
}

/**
 * Set or update a secret for a Worker script
 */
export async function handleWorkerSecretPut({
	client,
	scriptName,
	secretName,
	secretValue,
	accountId,
}: {
	client: Cloudflare
	scriptName: string
	secretName: string
	secretValue: string
	accountId: string
}): Promise<Cloudflare.Workers.Scripts.Secrets.SecretUpdateResponse> {
	return await client.workers.scripts.secrets.update(scriptName, {
		account_id: accountId,
		name: secretName,
		text: secretValue,
		type: 'secret_text',
	})
}

/**
 * Delete a secret from a Worker script
 */
export async function handleWorkerSecretDelete({
	client,
	scriptName,
	secretName,
	accountId,
}: {
	client: Cloudflare
	scriptName: string
	secretName: string
	accountId: string
}): Promise<Cloudflare.Workers.Scripts.Secrets.SecretDeleteResponse | null> {
	return await client.workers.scripts.secrets.delete(scriptName, secretName, {
		account_id: accountId,
	})
}
