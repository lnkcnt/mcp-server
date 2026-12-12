# lnkcnt-mcp-server

lnkcnt를 LLM으로 이용하세요!

## 포함된 도구

- `shorten_url`: URL 단축 (파라미터: `url`)
- `get_url_info`: 관리 ID로 정보 얻기 (파라미터: `manageId`)
- `report_url`: URL 신고 (파라미터: `shortId`, `reason`, `message`)
- `get_url_stats`: 관리 ID로 기간별 통계 얻기 (파라미터: `manageId`, `startYear`, `startMonth`, `endYear`, `endMonth`)

> 참고: `get_url_info`, `get_url_stats`의 `id` 파라미터는 `manageId`로, `report_url`의 `id` 파라미터는 `shortId`로 변경되었습니다.

## 요구 사항

- pnpm

## 실행

1. 의존성 설치

    `pnpm install`

2. 빌드

    `pnpm build`

    서버는 `dist/index.js`를 실행하므로, 시작 전에 반드시 빌드가 먼저 되어 있어야 합니다.

3. MCP 클라이언트(Codex, Claude Code, Antigravity 등)에 등록

예시:

```json
{
    "mcpServers": {
        "lnkcnt-mcp-server": {
            "command": "node",
            "args": ["dist/index.js", "lnkcnt-instance-url"],
            "cwd": "/your-project-path/lnkcnt-mcp"
        }
    }
}
```
