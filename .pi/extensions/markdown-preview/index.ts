import type { ExtensionAPI } from "@mariozechner/pi-coding-agent"
import type { MarkdownTheme } from "@mariozechner/pi-tui"
import { Box, Image, Markdown, Spacer, Text } from "@mariozechner/pi-tui"
import { Type } from "typebox"
import { execFile } from "node:child_process"
import { existsSync, statSync } from "node:fs"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { basename, dirname, extname, join, resolve } from "node:path"
import { tmpdir } from "node:os"
import { promisify } from "node:util"
import { fileURLToPath, pathToFileURL } from "node:url"

interface MarkdownBlock {
	type: "markdown"
	text: string
}

interface ImageBlock {
	type: "image"
	base64Data: string
	mimeType: string
	label: string
	source: string
}

type PreviewBlock = MarkdownBlock | ImageBlock

interface PreviewDetails {
	title: string
	sourceLabel: string
	baseReference: string
	blocks: PreviewBlock[]
}

interface RawImageBlock {
	type: "image"
	rawText: string
	src: string
	alt?: string
}

interface RawMarkdownBlock {
	type: "markdown"
	text: string
}

type RawBlock = RawImageBlock | RawMarkdownBlock

const IMAGE_MIME_BY_EXTENSION: Record<string, string> = {
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".gif": "image/gif",
	".webp": "image/webp",
}

const execFileAsync = promisify(execFile)
const EXTENSION_DIR = dirname(fileURLToPath(import.meta.url))
const LOCAL_MERMAID_CLI_PATHS = [
	resolve(EXTENSION_DIR, "node_modules/.bin/mmdc"),
	resolve(EXTENSION_DIR, "node_modules/.bin/mmdc.cmd"),
]

function findLocalMermaidCli(): string | null {
	for (const candidate of LOCAL_MERMAID_CLI_PATHS) {
		if (existsSync(candidate)) {
			return candidate
		}
	}

	return null
}

function isHttpUrl(value: string): boolean {
	return /^https?:\/\//i.test(value)
}

function stripOuterQuotes(value: string): string {
	if (value.length < 2) {
		return value
	}

	const first = value[0]
	const last = value[value.length - 1]
	if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
		return value.slice(1, -1)
	}

	return value
}

function createMarkdownTheme(theme: {
	fg: (name: string, text: string) => string
	bold: (text: string) => string
	italic: (text: string) => string
	strikethrough: (text: string) => string
	underline: (text: string) => string
}): MarkdownTheme {
	return {
		heading: text => theme.fg("accent", theme.bold(text)),
		link: text => theme.fg("accent", theme.underline(text)),
		linkUrl: text => theme.fg("dim", text),
		code: text => theme.fg("warning", text),
		codeBlock: text => theme.fg("toolOutput", text),
		codeBlockBorder: text => theme.fg("muted", text),
		quote: text => theme.fg("muted", text),
		quoteBorder: text => theme.fg("muted", text),
		hr: text => theme.fg("muted", text),
		listBullet: text => theme.fg("accent", text),
		bold: text => theme.bold(text),
		italic: text => theme.italic(text),
		strikethrough: text => theme.strikethrough(text),
		underline: text => theme.underline(text),
		codeBlockIndent: "  ",
	}
}

function detectMimeTypeFromPathOrUrl(source: string, explicitMimeType?: string | null): string {
	if (explicitMimeType) {
		return explicitMimeType.split(";")[0] ?? explicitMimeType
	}

	try {
		const url = new URL(source)
		const ext = extname(url.pathname).toLowerCase()
		return IMAGE_MIME_BY_EXTENSION[ext] ?? "image/png"
	} catch {
		const ext = extname(source).toLowerCase()
		return IMAGE_MIME_BY_EXTENSION[ext] ?? "image/png"
	}
}

function toBaseReferenceFromPath(path: string): string {
	const abs = resolve(path)
	const dir = dirname(abs)
	return pathToFileURL(dir.endsWith("/") ? dir : `${dir}/`).toString()
}

function toBaseReferenceFromWorkingDir(cwd: string): string {
	const asDir = cwd.endsWith("/") ? cwd : `${cwd}/`
	return pathToFileURL(asDir).toString()
}

async function resolveSourceInput(input: string, cwd: string): Promise<{
	markdownText: string
	sourceLabel: string
	baseReference: string
	title: string
}> {
	const cleaned = stripOuterQuotes(input.trim())

	if (isHttpUrl(cleaned)) {
		const response = await fetch(cleaned)
		if (!response.ok) {
			throw new Error(`Failed to fetch ${cleaned}: ${response.status} ${response.statusText}`)
		}
		const markdownText = await response.text()
		const url = new URL(cleaned)
		const title = decodeURIComponent(basename(url.pathname)) || url.hostname
		return {
			markdownText,
			sourceLabel: cleaned,
			baseReference: cleaned,
			title,
		}
	}

	if (cleaned.startsWith("file://")) {
		const localPath = fileURLToPath(cleaned)
		const markdownText = await readFile(localPath, "utf-8")
		return {
			markdownText,
			sourceLabel: localPath,
			baseReference: toBaseReferenceFromPath(localPath),
			title: basename(localPath),
		}
	}

	const localPath = resolve(cwd, cleaned)
	if (existsSync(localPath) && statSync(localPath).isFile()) {
		const markdownText = await readFile(localPath, "utf-8")
		return {
			markdownText,
			sourceLabel: localPath,
			baseReference: toBaseReferenceFromPath(localPath),
			title: basename(localPath),
		}
	}

	return {
		markdownText: cleaned,
		sourceLabel: "pasted markdown",
		baseReference: toBaseReferenceFromWorkingDir(cwd),
		title: "Markdown preview",
	}
}

function parseStandaloneImageParagraph(paragraph: string): { src: string; alt?: string } | null {
	const trimmed = paragraph.trim()

	const markdownImage = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/s)
	if (markdownImage) {
		const alt = markdownImage[1]?.trim() || undefined
		const target = markdownImage[2]?.trim()
		if (!target) {
			return null
		}
		const src = target.replace(/^<|>$/g, "").split(/\s+/)[0]
		return { src, alt }
	}

	const htmlImage = trimmed.match(/<img\s+[^>]*src=["']([^"']+)["'][^>]*>/i)
	if (htmlImage) {
		return { src: htmlImage[1] ?? "" }
	}

	return null
}

function splitTextIntoRawBlocks(text: string): RawBlock[] {
	const paragraphs = text.split(/\n{2,}/)
	const blocks: RawBlock[] = []
	let pendingMarkdown: string[] = []

	const flushMarkdown = () => {
		if (pendingMarkdown.length === 0) {
			return
		}
		blocks.push({ type: "markdown", text: pendingMarkdown.join("\n\n") })
		pendingMarkdown = []
	}

	for (const paragraph of paragraphs) {
		const image = parseStandaloneImageParagraph(paragraph)
		if (image) {
			flushMarkdown()
			blocks.push({
				type: "image",
				rawText: paragraph,
				src: image.src,
				alt: image.alt,
			})
			continue
		}

		pendingMarkdown.push(paragraph)
	}

	flushMarkdown()
	return blocks
}

function collectRawBlocks(markdownText: string): RawBlock[] {
	const lines = markdownText.split("\n")
	const blocks: RawBlock[] = []
	let textBuffer: string[] = []
	let i = 0

	const flushTextBuffer = () => {
		if (textBuffer.length === 0) {
			return
		}
		blocks.push(...splitTextIntoRawBlocks(textBuffer.join("\n")))
		textBuffer = []
	}

	while (i < lines.length) {
		const line = lines[i] ?? ""
		const fence = line.match(/^```\s*(.*)$/)
		const fenceInfo = fence?.[1]?.trim().toLowerCase() ?? ""

		if (fence && fenceInfo.startsWith("mermaid")) {
			flushTextBuffer()
			i += 1
			const codeLines: string[] = []
			while (i < lines.length) {
				const current = lines[i] ?? ""
				if (current.trim().startsWith("```")) {
					break
				}
				codeLines.push(current)
				i += 1
			}
			blocks.push({ type: "markdown", text: "```mermaid\n" + codeLines.join("\n") + "\n```" })
			// Skip closing fence if present.
			if (i < lines.length && lines[i]?.trim().startsWith("```")) {
				i += 1
			}
			continue
		}

		textBuffer.push(line)
		i += 1
	}

	flushTextBuffer()
	return blocks.filter(block => block.type !== "markdown" || block.text.trim().length > 0)
}

async function fetchBinary(url: string, signal?: AbortSignal): Promise<{ base64Data: string; mimeType: string }> {
	const response = await fetch(url, { signal })
	if (!response.ok) {
		throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`)
	}
	const mimeType = detectMimeTypeFromPathOrUrl(url, response.headers.get("content-type"))
	const buffer = Buffer.from(await response.arrayBuffer())
	return { base64Data: buffer.toString("base64"), mimeType }
}

async function resolveImageBlock(
	raw: RawImageBlock,
	baseReference: string,
	signal?: AbortSignal,
): Promise<PreviewBlock> {
	const resolvedUrl = new URL(raw.src, baseReference).toString()

	if (resolvedUrl.startsWith("data:")) {
		const match = resolvedUrl.match(/^data:([^;,]+)?(?:;base64)?,(.*)$/s)
		if (!match) {
			throw new Error("Unsupported data URL image")
		}
		const mimeType = match[1] || "image/png"
		const dataPart = match[2] ?? ""
		const decoded = resolvedUrl.includes(";base64,")
			? Buffer.from(dataPart, "base64")
			: Buffer.from(decodeURIComponent(dataPart), "utf-8")
		return {
			type: "image",
			base64Data: decoded.toString("base64"),
			mimeType,
			label: raw.alt || basename(raw.src) || "image",
			source: raw.src,
		}
	}

	if (resolvedUrl.startsWith("file://")) {
		const localPath = fileURLToPath(resolvedUrl)
		const buffer = await readFile(localPath)
		return {
			type: "image",
			base64Data: buffer.toString("base64"),
			mimeType: detectMimeTypeFromPathOrUrl(localPath),
			label: raw.alt || basename(localPath) || "image",
			source: raw.src,
		}
	}

	const fetched = await fetchBinary(resolvedUrl, signal)
	return {
		type: "image",
		base64Data: fetched.base64Data,
		mimeType: fetched.mimeType,
		label: raw.alt || basename(new URL(resolvedUrl).pathname) || "image",
		source: raw.src,
	}
}

async function renderMermaidLocally(code: string, signal?: AbortSignal): Promise<{ base64Data: string; mimeType: string }> {
	const cli = findLocalMermaidCli()
	if (!cli) {
		throw new Error(
			"Local Mermaid CLI not found. Run npm install in .pi/extensions/markdown-preview to install @mermaid-js/mermaid-cli.",
		)
	}

	const tempDir = await mkdtemp(join(tmpdir(), "pi-mermaid-"))
	const inputFile = join(tempDir, "diagram.mmd")
	const outputFile = join(tempDir, "diagram.png")

	try {
		await writeFile(inputFile, code, "utf-8")
		await execFileAsync(
			cli,
			["-i", inputFile, "-o", outputFile, "-t", "dark", "-b", "transparent", "-e", "png"],
			{
				signal,
				cwd: tempDir,
				maxBuffer: 10 * 1024 * 1024,
			},
		)
		const buffer = await readFile(outputFile)
		return {
			base64Data: buffer.toString("base64"),
			mimeType: "image/png",
		}
	} finally {
		await rm(tempDir, { recursive: true, force: true })
	}
}

async function resolveMermaidBlock(code: string, signal?: AbortSignal): Promise<PreviewBlock> {
	const fetched = await renderMermaidLocally(code, signal)
	return {
		type: "image",
		base64Data: fetched.base64Data,
		mimeType: fetched.mimeType,
		label: "mermaid diagram",
		source: "mermaid",
	}
}

async function buildPreviewBlocks(
	markdownText: string,
	baseReference: string,
	signal?: AbortSignal,
): Promise<PreviewBlock[]> {
	const rawBlocks = collectRawBlocks(markdownText)
	const resolvedBlocks: PreviewBlock[] = []

	for (const raw of rawBlocks) {
		if (raw.type === "markdown") {
			if (raw.text.trim().startsWith("```mermaid")) {
				const mermaidCode = raw.text
					.replace(/^```mermaid\n?/i, "")
					.replace(/\n?```$/, "")
					.trim()
				if (!mermaidCode) {
					continue
				}
				try {
					resolvedBlocks.push(await resolveMermaidBlock(mermaidCode, signal))
				} catch {
					resolvedBlocks.push({ type: "markdown", text: raw.text })
				}
				continue
			}

			resolvedBlocks.push({ type: "markdown", text: raw.text })
			continue
		}

		try {
			resolvedBlocks.push(await resolveImageBlock(raw, baseReference, signal))
		} catch {
			resolvedBlocks.push({ type: "markdown", text: raw.rawText })
		}
	}

	const nonEmptyBlocks = resolvedBlocks.filter(block => block.type !== "markdown" || block.text.trim().length > 0)
	const hasRenderableImage = nonEmptyBlocks.some(block => block.type === "image")
	if (!hasRenderableImage) {
		const mergedMarkdown = nonEmptyBlocks
			.filter((block): block is MarkdownBlock => block.type === "markdown")
			.map(block => block.text)
			.filter(text => text.trim().length > 0)

		if (mergedMarkdown.length > 1) {
			return [{ type: "markdown", text: mergedMarkdown.join("\n\n") }]
		}
	}

	return nonEmptyBlocks
}

function summarizePreview(details: PreviewDetails): string {
	const imageCount = details.blocks.filter(block => block.type === "image").length
	const markdownCount = details.blocks.filter(block => block.type === "markdown").length
	const renderCount = details.blocks.length
	return `${details.title} • ${renderCount} block${renderCount === 1 ? "" : "s"} • ${imageCount} image${imageCount === 1 ? "" : "s"} • ${markdownCount} markdown block${markdownCount === 1 ? "" : "s"}`
}

function buildMarkdownPreviewComponent(
	details: PreviewDetails,
	theme: {
		fg: (name: string, text: string) => string
		bold: (text: string) => string
		italic: (text: string) => string
		strikethrough: (text: string) => string
		underline: (text: string) => string
		bg: (name: string, text: string) => string
	},
	options: { expanded: boolean; showImages: boolean },
	existing?: Box,
): Box {
	const box = existing ?? new Box(1, 1, text => theme.bg("customMessageBg", text))
	box.clear()

	const markdownTheme = createMarkdownTheme(theme)
	const titleLine = `${theme.fg("customMessageLabel", theme.bold("markdown preview"))} ${theme.fg("dim", details.sourceLabel)}`
	box.addChild(new Text(titleLine, 0, 0))
	box.addChild(new Spacer(1))

	if (details.blocks.length === 0) {
		box.addChild(new Text(theme.fg("warning", "No renderable markdown content found."), 0, 0))
		return box
	}

	if (!options.expanded) {
		const hasImageBlock = details.blocks.some(block => block.type === "image")
		if (!hasImageBlock) {
			for (const block of details.blocks) {
				if (block.type === "markdown") {
					box.addChild(new Markdown(block.text, 0, 0, markdownTheme, {
						color: text => theme.fg("customMessageText", text),
					}))
					box.addChild(new Spacer(1))
				}
			}
			return box
		}

		box.addChild(new Text(theme.fg("toolOutput", summarizePreview(details)), 0, 0))
		box.addChild(new Spacer(1))
		box.addChild(new Text(theme.fg("muted", "Expand the tool output to show the full preview."), 0, 0))
		return box
	}

	for (const block of details.blocks) {
		if (block.type === "markdown") {
			box.addChild(new Markdown(block.text, 0, 0, markdownTheme, {
				color: text => theme.fg("customMessageText", text),
			}))
		} else if (options.showImages) {
			if (block.label) {
				box.addChild(new Text(theme.fg("muted", `↳ ${block.label}`), 0, 0))
			}
			box.addChild(
				new Image(block.base64Data, block.mimeType, { fallbackColor: text => theme.fg("muted", text) }, {
					filename: block.source,
					maxWidthCells: 80,
					maxHeightCells: 24,
				}),
			)
		} else {
			box.addChild(new Text(theme.fg("muted", `[image hidden: ${block.label}]`), 0, 0))
		}
		box.addChild(new Spacer(1))
	}

	return box
}

export default function markdownPreviewExtension(pi: ExtensionAPI) {
	pi.registerMessageRenderer("markdown-preview", (message, options, theme) => {
		const details = message.details as PreviewDetails | undefined
		if (!details) {
			const box = new Box(1, 1, text => theme.bg("customMessageBg", text))
			box.addChild(new Text(theme.fg("warning", "Markdown preview missing details."), 0, 0))
			return box
		}

		return buildMarkdownPreviewComponent(details, theme, {
			expanded: options.expanded,
			showImages: true,
		})
	})

	pi.registerTool({
		name: "markdown_preview",
		label: "markdown_preview",
		description: "Render markdown, mermaid diagrams, and inline images in the pi TUI.",
		promptSnippet: "Render markdown and mermaid diagrams with inline images",
		promptGuidelines: [
			"Use this when the user wants to inspect markdown visually.",
			"Prefer it for README previews, architecture docs, and mermaid diagrams.",
			"It supports local file paths, URLs, and raw markdown text.",
		],
		parameters: Type.Object({
			text: Type.Optional(Type.String({ description: "Raw markdown text to render" })),
			path: Type.Optional(Type.String({ description: "Path to a local markdown file" })),
			url: Type.Optional(Type.String({ description: "URL to markdown content" })),
			title: Type.Optional(Type.String({ description: "Optional title for the preview" })),
		}),
		renderShell: "self",
		async execute(_toolCallId, params, signal) {
			const cwd = process.cwd()
			const requested = params.path ?? params.url ?? params.text ?? ""
			if (!requested.trim()) {
				throw new Error("markdown_preview requires text, path, or url")
			}

			const source = params.path
				? await resolveSourceInput(params.path, cwd)
				: params.url
					? await resolveSourceInput(params.url, cwd)
					: {
						markdownText: params.text ?? "",
						sourceLabel: params.title ?? "pasted markdown",
						baseReference: toBaseReferenceFromWorkingDir(cwd),
						title: params.title ?? "Markdown preview",
					}

			const blocks = await buildPreviewBlocks(source.markdownText, source.baseReference, signal)
			const details: PreviewDetails = {
				title: params.title ?? source.title,
				sourceLabel: source.sourceLabel,
				baseReference: source.baseReference,
				blocks,
			}

			return {
				content: [{ type: "text", text: `Rendered ${summarizePreview(details)}` }],
				details,
			}
		},
		renderCall(args, theme, context) {
			const previewArgs = args as { text?: string; path?: string; url?: string; title?: string } | undefined
			const label = previewArgs?.title || previewArgs?.path || previewArgs?.url || "markdown"
			const text = context.lastComponent instanceof Text ? context.lastComponent : new Text("", 0, 0)
			text.setText(`${theme.fg("toolTitle", theme.bold("markdown_preview"))} ${theme.fg("accent", label)}`)
			return text
		},
		renderResult(result, { expanded, isPartial }, theme, context) {
			if (isPartial) {
				return new Text(theme.fg("warning", "Rendering..."), 0, 0)
			}

			const details = result.details as PreviewDetails | undefined
			if (!details) {
				return new Text(theme.fg("error", "No preview details available."), 0, 0)
			}

			const previewBox = context.lastComponent instanceof Box ? context.lastComponent : undefined
			return buildMarkdownPreviewComponent(details, theme, {
				expanded,
				showImages: context.showImages,
			}, previewBox)
		},
	})

	pi.registerCommand("md", {
		description: "Render markdown, mermaid, and inline images",
		handler: async (args, ctx) => {
			if (!ctx.hasUI) {
				ctx.ui.notify("Markdown preview requires an interactive UI.", "warning")
				return
			}

			let input = args.trim()
			if (!input) {
				try {
					input = await ctx.ui.editor("Markdown preview", "")
				} catch {
					return
				}
			}

			if (!input.trim()) {
				ctx.ui.notify("Nothing to preview.", "warning")
				return
			}

			const source = await resolveSourceInput(input, ctx.cwd)
			const blocks = await buildPreviewBlocks(source.markdownText, source.baseReference, ctx.signal)
			const details: PreviewDetails = {
				title: source.title,
				sourceLabel: source.sourceLabel,
				baseReference: source.baseReference,
				blocks,
			}

			pi.sendMessage({
				customType: "markdown-preview",
				content: `Rendered ${summarizePreview(details)}`,
				display: true,
				details,
			})
		},
	})
}
