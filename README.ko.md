[English](README.md) | **한국어**

# @lnkcnt/mcp-server

lnkcnt를 LLM으로 이용하세요!

## 요구 사항

- 다음 JavaScript 런타임 중 하나
    - Node.js 22 이상 (권장)
    - Deno 2.9 이상
    - Bun 1.4 이상

## 실행

```sh
# Node.js
npx -y @lnkcnt/mcp-server <lnkcnt-instance-url>
# Bun
bunx --bun @lnkcnt/mcp-server <lnkcnt-instance-url>
# Deno
deno run --allow-read --allow-net npm:@lnkcnt/mcp-server <lnkcnt-instance-url>
```

lnkcnt 인스턴스 URL(`http` 또는 `https`)은 필수 인자입니다.

MCP 클라이언트(Codex, Claude Code, Antigravity 등)에 등록하는 예시:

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

Bun으로 실행하는 경우:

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

Deno로 실행하는 경우:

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

## 포함된 도구

- `shorten_url`: URL 단축 (파라미터: `url`)
- `get_url_info`: 관리 ID로 정보 얻기 (파라미터: `manageId`)
- `report_url`: URL 신고 (파라미터: `shortId`, `reason`, `message`)
- `get_url_stats`: 관리 ID로 기간별 통계 얻기 (파라미터: `manageId`, `startYear`, `startMonth`, `endYear`, `endMonth`)

## 개발

pnpm이 필요합니다.

1. 의존성 설치

    `pnpm install`

2. 빌드

    `pnpm build`

3. 빌드 결과 실행

    `pnpm start <lnkcnt-instance-url>`
