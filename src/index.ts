#!/usr/bin/env node
import { McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import { z } from "zod";
import ky, { HTTPError, type Options } from "ky";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { parseArgs } from "node:util";
import { readFileSync } from "node:fs";

const packageJson = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf-8")
) as { version: string };

const args = parseArgs({
    allowPositionals: true,
});
const urlValidator = z.url({ protocol: /^https?$/ });
const url = urlValidator.safeParse(args.positionals[0]);
const api = ky.create({
    timeout: 10_000,
    retry: { limit: 2, methods: ["get"] },
});

/**
 * lnkcnt API를 호출하고 그 결과를 MCP 도구 응답으로 변환합니다.
 * @param method HTTP 메서드
 * @param requestUrl 요청 URL
 * @param options ky 요청 옵션
 * @returns 성공 시 JSON 응답, 실패 시 `isError`가 설정된 응답
 */
async function callApi(
    method: "get" | "post",
    requestUrl: string,
    options?: Options
): Promise<CallToolResult> {
    console.error(
        `Sending ${method.toUpperCase()} request to '${requestUrl}'...`
    );
    try {
        const output = await api(requestUrl, { ...options, method });
        const data = (await output.json()) as Record<string, unknown>;
        return {
            content: [{ type: "text", text: JSON.stringify(data) }],
            structuredContent: data,
        };
    } catch (error: unknown) {
        if (error instanceof HTTPError) {
            const body = error.data;
            const detail =
                body === undefined
                    ? error.message
                    : typeof body === "string"
                      ? body
                      : JSON.stringify(body);
            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: `HTTP ${error.response.status}: ${detail}`,
                    },
                ],
            };
        }
        const message = error instanceof Error ? error.message : String(error);
        return {
            isError: true,
            content: [{ type: "text", text: message }],
        };
    }
}

/**
 * 새로운 MCP 서버 인스턴스를 생성합니다.
 */
function createServer(): McpServer {
    if (!url || !url.data) {
        throw new Error("인스턴스 URL이 필요합니다.");
    }

    const instanceUrl = url.data.endsWith("/")
        ? url.data.slice(0, -1)
        : url.data;
    const server = new McpServer(
        {
            name: "lnkcnt-mcp",
            version: packageJson.version,
        },
        {
            instructions:
                "해당 MCP 서버를 사용해 lnkcnt 서비스와 상호작용할 수 있습니다.\n" +
                "사용자가 URL의 단축을 요청하거나, 'lnkcnt'를 직접 언급한다면 해당 MCP 서버를 사용하세요.",
        }
    );

    server.registerTool(
        "shorten_url",
        {
            title: "Shorten URL",
            description:
                "URL을 단축하고 단축 ID(generatedId)와 관리 ID(managePage)를 반환합니다.\n" +
                `단축된 URL은 ${instanceUrl}/{generatedId} 형식입니다.\n` +
                `관리 페이지는 ${instanceUrl}/manage/{managePage} 형식입니다.\n` +
                "요청이 실패하면 isError 응답이 반환되며, 텍스트는 `HTTP {상태 코드}: {응답 본문}` 형식입니다.\n" +
                "주의: 호출할 때마다 새 단축 링크가 생성됩니다.",
            annotations: {
                readOnlyHint: false,
                destructiveHint: false,
                idempotentHint: false,
                openWorldHint: false,
            },
            inputSchema: z.object({
                url: z.httpUrl().describe("단축할 원본 URL"),
            }),
            outputSchema: z.object({
                success: z.boolean(),
                message: z.string(),
                generatedId: z.optional(z.nanoid()),
                managePage: z.optional(z.string().length(32)),
                errors: z.optional(
                    z.object({
                        errors: z.array(z.string()),
                        properties: z.optional(z.array(z.string())),
                    })
                ),
            }),
        },
        async ({ url }) =>
            callApi("post", `${instanceUrl}/api/url/shorten`, {
                json: { url },
            })
    );

    server.registerTool(
        "get_url_info",
        {
            title: "Get URL information",
            description:
                "관리 ID(manageId, 32자)로 단축 URL의 정보를 조회합니다.\n" +
                "반환 필드: 단축 ID(id), 원본 URL(redirect_url), 총 클릭 수(click_count), 클릭 기록(clicks).\n" +
                `단축된 URL은 ${instanceUrl}/{id} 형식입니다.\n` +
                "존재하지 않는 관리 ID를 전달하면 오류가 반환됩니다.",
            annotations: {
                readOnlyHint: true,
                destructiveHint: false,
                idempotentHint: true,
                openWorldHint: false,
            },
            inputSchema: z.object({
                manageId: z.string().length(32).describe("관리 ID (32자)"),
            }),
            outputSchema: z.object({
                success: z.boolean(),
                message: z.optional(z.string()),
                id: z.optional(z.nanoid()),
                redirect_url: z.optional(z.httpUrl()),
                click_count: z.optional(z.number().nonnegative().int()),
                clicks: z.optional(
                    z.array(z.object({ date: z.iso.datetime() }))
                ),
            }),
        },
        async ({ manageId }) =>
            callApi("get", `${instanceUrl}/api/url/manage`, {
                searchParams: { id: manageId },
            })
    );

    server.registerTool(
        "report_url",
        {
            title: "Report URL",
            description:
                "단축 ID(shortId)로 URL을 신고합니다. 신고 사유(reason)와 상세 메시지(message)가 필요합니다.\n" +
                "반환 필드: 성공 여부(success), 신고 ID(reportId), 실패 사유(error).\n" +
                "존재하지 않는 단축 ID를 전달하면 오류가 반환됩니다.\n" +
                "주의: 같은 URL을 반복 신고하면 신고가 중복 생성됩니다.",
            annotations: {
                readOnlyHint: false,
                destructiveHint: false,
                idempotentHint: false,
                openWorldHint: false,
            },
            inputSchema: z.object({
                shortId: z.nanoid().describe("신고할 URL의 단축 ID"),
                reason: z
                    .enum([
                        "phishing",
                        "malware",
                        "spam",
                        "redirectloop",
                        "unaccessible",
                        "adult",
                        "harassment",
                        "violence",
                        "illegal",
                        "other",
                    ])
                    .describe("신고 사유"),
                message: z
                    .string()
                    .trim()
                    .min(1)
                    .max(300)
                    .describe("신고 상세 메시지 (1-300자)"),
            }),
            outputSchema: z.object({
                success: z.boolean(),
                reportId: z.optional(z.number().nonnegative().int()),
                error: z.optional(z.string()),
            }),
        },
        async ({ shortId, reason, message }) =>
            callApi("post", `${instanceUrl}/api/report`, {
                json: { id: shortId, reason, message },
            })
    );

    server.registerTool(
        "get_url_stats",
        {
            title: "Get URL stats",
            description:
                "관리 ID(manageId, 32자)로 단축 URL의 기간별 클릭 통계를 조회합니다.\n" +
                "시작 연도와 월(startYear, startMonth)은 필수이며, 종료 연도와 월(endYear, endMonth)은 선택입니다.\n" +
                "반환 필드: 성공 여부(success), 메시지(message), 날짜별 클릭 수(data: date, sum).\n" +
                "존재하지 않는 관리 ID를 전달하면 오류가 반환됩니다.",
            annotations: {
                readOnlyHint: true,
                destructiveHint: false,
                idempotentHint: true,
                openWorldHint: false,
            },
            inputSchema: z.object({
                manageId: z.string().length(32).describe("관리 ID (32자)"),
                startYear: z
                    .number()
                    .positive()
                    .int()
                    .describe("조회 시작 연도"),
                startMonth: z
                    .number()
                    .min(1)
                    .max(12)
                    .int()
                    .describe("조회 시작 월 (1-12)"),
                endYear: z
                    .optional(z.number().positive().int())
                    .describe("조회 종료 연도 (생략 가능)"),
                endMonth: z
                    .optional(z.number().min(1).max(12).int())
                    .describe("조회 종료 월 (1-12, 생략 가능)"),
            }),
            outputSchema: z.object({
                success: z.boolean(),
                message: z.string(),
                data: z.array(
                    z.object({
                        date: z.iso.date(),
                        sum: z.number().nonnegative().int(),
                    })
                ),
            }),
        },
        async ({ manageId, startYear, startMonth, endYear, endMonth }) =>
            callApi("get", `${instanceUrl}/api/charts`, {
                searchParams: {
                    id: manageId,
                    startYear,
                    startMonth,
                    endYear,
                    endMonth,
                },
            })
    );

    return server;
}

async function main() {
    if (!args.positionals[0]) {
        console.error("ERROR: lnkcnt 인스턴스 URL이 제공되지 않았습니다.");
        process.exit(2);
    } else if (!url.success) {
        console.error("ERROR: lnkcnt 인스턴스 URL이 올바르지 않습니다.");
        process.exit(2);
    }

    process.on("SIGINT", () => {
        console.error("Exitting...");
        process.exit(0);
    });
    serveStdio(createServer);
    console.error("lnkcnt MCP server is running. Press CTRL+C to stop.");
}

void main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Failed to start MCP server: ${message}\n`);
    process.exit(1);
});
