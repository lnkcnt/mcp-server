**English** | [한국어](README.ko.md)

# @lnkcnt/mcp-server

Use lnkcnt with LLMs!

## Requirements

- One of the following JavaScript runtimes
    - Node.js 22+ (recommended)
    - Deno 2.9+
    - Bun 1.4+

## Usage

```sh
# Node.js
npx -y @lnkcnt/mcp-server <lnkcnt-instance-url>
# Bun
bunx --bun @lnkcnt/mcp-server <lnkcnt-instance-url>
# Deno
deno run --allow-read --allow-net npm:@lnkcnt/mcp-server <lnkcnt-instance-url>
```

The lnkcnt instance URL (`http` or `https`) is a required argument.

Example of registering the server with an MCP client (Codex, Claude Code, Antigravity, etc.):

```json
{
    "mcpServers": {
        "lnkcnt-mcp-server": {
            "command": "npx",
            "args": ["-y", "@lnkcnt/mcp-server", "<lnkcnt-instance-url>"]
        }
    }
}
```

With Bun:

```json
{
    "mcpServers": {
        "lnkcnt-mcp-server": {
            "command": "bunx",
            "args": ["--bun", "@lnkcnt/mcp-server", "<lnkcnt-instance-url>"]
        }
    }
}
```

With Deno:

```json
{
    "mcpServers": {
        "lnkcnt-mcp-server": {
            "command": "deno",
            "args": [
                "run",
                "--allow-read",
                "--allow-net",
                "npm:@lnkcnt/mcp-server",
                "<lnkcnt-instance-url>"
            ]
        }
    }
}
```

## Included tools

- `shorten_url`: Shorten a URL (parameter: `url`)
- `get_url_info`: Get information by management ID (parameter: `manageId`)
- `report_url`: Report a URL (parameters: `shortId`, `reason`, `message`)
- `get_url_stats`: Get statistics by period using a management ID (parameters: `manageId`, `startYear`, `startMonth`, `endYear`, `endMonth`)

## Development

Requires pnpm.

1. Install dependencies

    `pnpm install`

2. Build

    `pnpm build`

3. Run the build output

    `pnpm start <lnkcnt-instance-url>`
