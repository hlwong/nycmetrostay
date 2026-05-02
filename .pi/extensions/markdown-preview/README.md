# Markdown + Mermaid Preview Extension

Loads a `markdown-preview` message renderer, a `markdown_preview` tool, and a `/md` command.

## Usage

- `/md` — opens an editor prompt for pasted markdown
- `/md path/to/file.md` — previews a local markdown file, including text-only docs
- `/md https://example.com/readme.md` — previews remote markdown
- Tool: `markdown_preview` — lets the agent render markdown/mermaid on demand

## Features

- Renders markdown with the built-in TUI `Markdown` component, even when the file has no Mermaid diagrams or images
- Renders Mermaid fences locally as inline terminal images
- Renders standalone markdown image blocks inline when the terminal supports images
- Falls back to readable text when image rendering is unavailable

## Notes

- Mermaid diagrams are rendered locally through `@mermaid-js/mermaid-cli`.
- Run `npm install` in this extension directory after pulling it the first time.
- Inline terminal images work in supported terminals such as Kitty, iTerm2, Ghostty, and WezTerm.
