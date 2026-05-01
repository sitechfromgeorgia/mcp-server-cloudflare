import { z } from 'zod'

/**
 * Zod schema for a Worker script name.
 */
export const WorkerScriptNameSchema: z.ZodType<string> = z
	.string()
	.min(1)
	.describe('The name of the Worker script')

/**
 * Zod schema for a secret name.
 */
export const WorkerSecretNameSchema: z.ZodType<string> = z
	.string()
	.min(1)
	.describe('The name of the secret/environment variable')

/**
 * Zod schema for a secret value.
 */
export const WorkerSecretValueSchema: z.ZodType<string> = z
	.string()
	.describe('The value of the secret to set')
