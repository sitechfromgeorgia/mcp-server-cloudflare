import { z } from 'zod'

/**
 * Zod schema for a Pages project name.
 */
export const PagesProjectNameSchema: z.ZodType<string> = z
	.string()
	.min(1)
	.describe('The name of the Cloudflare Pages project')

/**
 * Zod schema for an environment variable name.
 */
export const PagesEnvVarNameSchema: z.ZodType<string> = z
	.string()
	.min(1)
	.describe('The name of the environment variable')

/**
 * Zod schema for an environment variable value.
 */
export const PagesEnvVarValueSchema: z.ZodType<string> = z
	.string()
	.describe('The value of the environment variable to set')

/**
 * Zod schema for the Pages deployment environment (preview or production).
 */
export const PagesEnvironmentSchema: z.ZodType<'preview' | 'production'> = z
	.enum(['preview', 'production'])
	.describe('The deployment environment: preview or production')

/**
 * Zod schema for the environment variable type (plain_text or secret_text).
 */
export const PagesEnvVarTypeSchema: z.ZodType<'plain_text' | 'secret_text'> = z
	.enum(['plain_text', 'secret_text'])
	.describe('The type of environment variable: plain_text (visible) or secret_text (encrypted)')
