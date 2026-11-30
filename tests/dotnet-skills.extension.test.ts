import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import dotnetSkillsExtension, {
	classifyRelativePath,
	classifyTarget,
	detectHarness,
	type ExtensionAPILike,
	type ExtensionContextLike,
	extractBashReadTargets,
	extractBashReadTargetsWithCwd,
	getSelfBundleRoot,
	isDotnetWorkspace,
	resolveBundleRoot,
	stripReadSelectors,
	toolCallTouchesDotnet,
} from "../extensions/dotnet-skills.ts";

interface MockHost {
	api: ExtensionAPILike;
	handlers: Map<string, Array<(event: unknown, ctx: ExtensionContextLike) => unknown>>;
	labelsCalled: unknown[][];
	sentMessages: Array<{ message: unknown; options: unknown }>;
	emit: (eventName: string, event: unknown, ctx: ExtensionContextLike) => Promise<unknown[]>;
}

function createMockHost(kind: "omp" | "pi"): MockHost {
	const handlers = new Map<string, Array<(event: unknown, ctx: ExtensionContextLike) => unknown>>();
	const labelsCalled: unknown[][] = [];
	const sentMessages: Array<{ message: unknown; options: unknown }> = [];

	const api: ExtensionAPILike = {
		...(kind === "omp"
			? {
					zod: {},
					setLabel: (label: unknown) => {
						labelsCalled.push([label]);
					},
				}
			: {
					setLabel: (entryId: unknown, label: unknown) => {
						labelsCalled.push([entryId, label]);
					},
				}),
		sendMessage: (message, options) => {
			sentMessages.push({ message, options });
		},
		on: ((event: string, handler: (event: unknown, ctx: ExtensionContextLike) => unknown) => {
			const list = handlers.get(event) ?? [];
			list.push(handler);
			handlers.set(event, list);
		}) as ExtensionAPILike["on"],
	};

	return {
		api,
		handlers,
		labelsCalled,
		sentMessages,
		async emit(eventName: string, event: unknown, ctx: ExtensionContextLike): Promise<unknown[]> {
			const list = handlers.get(eventName) ?? [];
			const results: unknown[] = [];
			for (const fn of list) {
				results.push(await fn(event, ctx));
			}
			return results;
		},
	};
}

describe("dotnet-skills extension helpers", () => {
	test("detectHarness distinguishes OMP from Pi", () => {
		expect(detectHarness(createMockHost("omp").api)).toBe("omp");
		expect(detectHarness(createMockHost("pi").api)).toBe("pi");
	});

	test("getSelfBundleRoot resolves repository root", () => {
		const prevRoot = process.env.DOTNET_SKILLS_ROOT;
		delete process.env.DOTNET_SKILLS_ROOT;
		try {
			const expectedRoot = path.resolve(import.meta.dir, "..");
			expect(getSelfBundleRoot()).toBe(expectedRoot);
			expect(resolveBundleRoot(os.tmpdir())).toBe(expectedRoot);
		} finally {
			if (prevRoot === undefined) delete process.env.DOTNET_SKILLS_ROOT;
			else process.env.DOTNET_SKILLS_ROOT = prevRoot;
		}
	});

	test("stripReadSelectors preserves skill:// scheme and removes line/raw selectors", () => {
		expect(stripReadSelectors("skill://dotnet-skills/index.md:1-50")).toBe("skill://dotnet-skills/index.md");
		expect(stripReadSelectors("skill://dotnet-skills/dotnet.md:1-10:raw")).toBe("skill://dotnet-skills/dotnet.md");
		expect(stripReadSelectors("Program.cs:-20")).toBe("Program.cs");
		expect(stripReadSelectors("Program.cs:10+30")).toBe("Program.cs");
	});

	test("classifyRelativePath maps bundle tiers", () => {
		expect(classifyRelativePath("SKILL.md")).toEqual(["router_loaded", "SKILL.md"]);
		expect(classifyRelativePath("dotnet.md")).toEqual(["baseline_read", "dotnet.md"]);
		expect(classifyRelativePath("index.md")).toEqual(["index_read", "index.md"]);
		expect(classifyRelativePath("core-language/index.md")).toEqual(["index_read", "core-language/index.md"]);
		expect(classifyRelativePath("core-language/csharp-async/guide.md")).toEqual([
			"guide_read",
			"core-language/csharp-async/guide.md",
		]);
		expect(classifyRelativePath("core-language/dotnet-timezone/references/code-patterns.md")).toEqual([
			"reference_read",
			"core-language/dotnet-timezone/references/code-patterns.md",
		]);
		expect(classifyRelativePath("hooks/README.md")).toBeNull();
	});

	test("classifyTarget handles skill:// URIs and filesystem paths", () => {
		const root = path.resolve(import.meta.dir, "..");
		expect(classifyTarget("skill://dotnet-skills", root, root)).toEqual(["router_loaded", "SKILL.md"]);
		expect(classifyTarget("skill://dotnet-skills/core-language/index.md:1-40", root, root)).toEqual([
			"index_read",
			"core-language/index.md",
		]);
		expect(classifyTarget(path.join(root, "dotnet.md") + ":raw", root, root)).toEqual([
			"baseline_read",
			"dotnet.md",
		]);
	});

	test("toolCallTouchesDotnet detects .NET files, hashline edits, and bash commands", () => {
		expect(toolCallTouchesDotnet("read", { path: "src/MyApp/Program.cs:1-50" })).toBe(true);
		expect(toolCallTouchesDotnet("write", { path: "Directory.Packages.props" })).toBe(true);
		expect(toolCallTouchesDotnet("write", { path: "src/MyApp/MyApp.csproj" })).toBe(true);
		expect(
			toolCallTouchesDotnet("edit", { input: "[src/MyApp/Program.cs#A1B2]\nPUT 1.=1:\n+namespace MyApp;" }),
		).toBe(true);
		expect(toolCallTouchesDotnet("bash", { command: "dotnet test ./tests/MyApp.Tests.csproj" })).toBe(true);
		expect(toolCallTouchesDotnet("read", { path: "README.md" })).toBe(false);
		expect(toolCallTouchesDotnet("bash", { command: "git status" })).toBe(false);
	});

	test("extractBashReadTargets captures explicit reads and ignores search commands", () => {
		expect(extractBashReadTargets("cat -n dotnet.md && head -n 20 index.md")).toEqual(["dotnet.md", "index.md"]);
		expect(extractBashReadTargets("rg dotnet.md . && find . -name '*.md'")).toEqual([]);
		expect(extractBashReadTargets("sed -n '1,30p' core-language/index.md")).toEqual(["core-language/index.md"]);
	});

	test("extractBashReadTargetsWithCwd tracks cd segments when enabled", () => {
		const root = path.resolve(import.meta.dir, "..");
		expect(
			extractBashReadTargetsWithCwd(
				`cd "${root}" && cat dotnet.md && cd core-language && head -n 5 index.md`,
				os.tmpdir(),
				true,
			),
		).toEqual([
			{ target: "dotnet.md", cwd: root },
			{ target: "index.md", cwd: path.join(root, "core-language") },
		]);
		expect(extractBashReadTargetsWithCwd("cd - && cat dotnet.md", root, true)).toEqual([
			{ target: "dotnet.md", cwd: root },
		]);
		expect(extractBashReadTargetsWithCwd("cd subdir && cat dotnet.md", root, false)).toEqual([
			{ target: "dotnet.md", cwd: root },
		]);
	});
});

describe("dotnet-skills extension lifecycle (OMP & Pi)", () => {
	let tmpDir: string;
	let logDir: string;
	let dotnetWorkspace: string;
	let nonDotnetWorkspace: string;
	let prevLogDir: string | undefined;
	let prevRoot: string | undefined;

	beforeEach(() => {
		tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "dotnet-skills-ext-test-"));
		logDir = path.join(tmpDir, "logs");
		dotnetWorkspace = path.join(tmpDir, "dotnet-repo");
		nonDotnetWorkspace = path.join(tmpDir, "polyglot-repo");
		fs.mkdirSync(dotnetWorkspace, { recursive: true });
		fs.mkdirSync(nonDotnetWorkspace, { recursive: true });
		fs.writeFileSync(
			path.join(dotnetWorkspace, "MyApp.csproj"),
			'<Project Sdk="Microsoft.NET.Sdk"></Project>\n',
			"utf8",
		);

		prevLogDir = process.env.DOTNET_SKILLS_LOG_DIR;
		prevRoot = process.env.DOTNET_SKILLS_ROOT;
		process.env.DOTNET_SKILLS_LOG_DIR = logDir;
		delete process.env.DOTNET_SKILLS_ROOT;
	});

	afterEach(() => {
		if (prevLogDir === undefined) delete process.env.DOTNET_SKILLS_LOG_DIR;
		else process.env.DOTNET_SKILLS_LOG_DIR = prevLogDir;

		if (prevRoot === undefined) delete process.env.DOTNET_SKILLS_ROOT;
		else process.env.DOTNET_SKILLS_ROOT = prevRoot;

		fs.rmSync(tmpDir, { recursive: true, force: true });
	});

	test("OMP host sets label, nudges once per context, resets on compact, and logs omp harness", async () => {
		const host = createMockHost("omp");
		dotnetSkillsExtension(host.api);

		expect(host.labelsCalled).toEqual([["dotnet-skills"]]);
		expect(isDotnetWorkspace(dotnetWorkspace)).toBe(true);

		const ctx: ExtensionContextLike = {
			cwd: dotnetWorkspace,
			sessionManager: { getSessionId: () => "omp-sess-1" },
		};

		// First before_agent_start injects nudge with attribution: "agent"
		const first = await host.emit("before_agent_start", {}, ctx);
		expect(first).toHaveLength(1);
		const firstObj = first[0] as {
			message?: { customType: string; display: boolean; attribution?: string; content: string };
		};
		expect(firstObj.message?.customType).toBe("dotnet-skills-nudge");
		expect(firstObj.message?.display).toBe(false);
		expect(firstObj.message?.attribution).toBe("agent");
		expect(firstObj.message?.content).toContain("index.md");

		// Retried before_agent_start before agent_start still returns the nudge and does not double-log
		const retried = await host.emit("before_agent_start", {}, ctx);
		expect(retried[0]).toMatchObject({ message: { customType: "dotnet-skills-nudge" } });
		expect(fs.existsSync(path.join(logDir, "usage.jsonl"))).toBe(false);

		// Once agent_start commits the turn, subsequent before_agent_start in same context is deduplicated
		await host.emit("agent_start", {}, ctx);
		const second = await host.emit("before_agent_start", {}, ctx);
		expect(second).toEqual([undefined]);

		// Compaction resets context nudge
		await host.emit("session_compact", {}, ctx);
		const afterCompact = await host.emit("before_agent_start", {}, ctx);
		expect(afterCompact[0]).toMatchObject({ message: { customType: "dotnet-skills-nudge" } });
		await host.emit("turn_start", {}, ctx);

		// tool_result logs skill:// read
		await host.emit(
			"tool_result",
			{ toolName: "read", input: { path: "skill://dotnet-skills/core-language/csharp-async/guide.md:1-40" } },
			ctx,
		);

		const lines = fs
			.readFileSync(path.join(logDir, "usage.jsonl"), "utf8")
			.trim()
			.split("\n")
			.map((l) => JSON.parse(l) as Record<string, unknown>);

		// hook_nudged logged only once per session even after compaction
		expect(lines).toHaveLength(2);
		expect(lines[0]).toMatchObject({
			harness: "omp",
			session_id: "omp-sess-1",
			event: "hook_nudged",
			target: "index.md",
		});
		expect(lines[1]).toMatchObject({
			harness: "omp",
			session_id: "omp-sess-1",
			event: "guide_read",
			target: "core-language/csharp-async/guide.md",
		});
	});

	test("OMP host fallback nudge on tool_call returns additionalContext in polyglot repo", async () => {
		const host = createMockHost("omp");
		dotnetSkillsExtension(host.api);

		const ctx: ExtensionContextLike = {
			cwd: nonDotnetWorkspace,
			sessionManager: { getSessionId: () => "omp-sess-2" },
		};

		const beforeRes = await host.emit("before_agent_start", {}, ctx);
		expect(beforeRes).toEqual([undefined]);

		const callRes = await host.emit(
			"tool_call",
			{ toolName: "read", input: { path: "services/api/Program.cs" } },
			ctx,
		);
		expect(callRes[0]).toMatchObject({
			additionalContext: expect.stringContaining(".NET workspace/file detected."),
		});
	});

	test("Pi host never calls 2-arg setLabel, omits attribution, uses sendMessage on tool_call, and logs pi harness", async () => {
		const host = createMockHost("pi");
		dotnetSkillsExtension(host.api);

		expect(host.labelsCalled).toEqual([]);

		// Workspace nudge omits OMP-only attribution
		const dotnetCtx: ExtensionContextLike = {
			cwd: dotnetWorkspace,
			sessionManager: { getSessionId: () => "pi-sess-1" },
		};
		const wsRes = await host.emit("before_agent_start", {}, dotnetCtx);
		expect(wsRes[0]).toMatchObject({ message: { customType: "dotnet-skills-nudge", display: false } });
		const wsEntry = wsRes[0];
		const wsMsg = wsEntry && typeof wsEntry === "object" && "message" in wsEntry ? wsEntry.message : null;
		expect(wsMsg && typeof wsMsg === "object" && "attribution" in wsMsg).toBe(false);
		await host.emit("agent_start", {}, dotnetCtx);
		await host.emit("session_tree", {}, dotnetCtx);
		const polyCtx: ExtensionContextLike = {
			cwd: nonDotnetWorkspace,
			sessionManager: { getSessionId: () => "pi-sess-2" },
		};
		const callRes = await host.emit("tool_call", { toolName: "read", input: { path: "src/Tool/Program.cs" } }, polyCtx);
		expect(callRes).toEqual([undefined]);
		expect(host.sentMessages).toHaveLength(1);
		expect(host.sentMessages[0]).toMatchObject({
			message: { customType: "dotnet-skills-nudge", display: false },
			options: { deliverAs: "steer", triggerTurn: true },
		});

		// Telemetry uses harness: "pi"
		const root = path.resolve(import.meta.dir, "..");
		await host.emit(
			"tool_result",
			{ toolName: "bash", input: { command: `cat ${path.join(root, "dotnet.md")}` } },
			polyCtx,
		);

		const lines = fs
			.readFileSync(path.join(logDir, "usage.jsonl"), "utf8")
			.trim()
			.split("\n")
			.map((l) => JSON.parse(l) as Record<string, unknown>);

		expect(lines.some((r) => r.harness === "pi" && r.session_id === "pi-sess-1" && r.event === "hook_nudged")).toBe(true);
		expect(lines.some((r) => r.harness === "pi" && r.session_id === "pi-sess-2" && r.event === "baseline_read")).toBe(true);
	});

	test("tool_result classifies multi-path reads and bash commands with effective cwd", async () => {
		const host = createMockHost("omp");
		dotnetSkillsExtension(host.api);

		const root = path.resolve(import.meta.dir, "..");
		const ctx: ExtensionContextLike = {
			cwd: nonDotnetWorkspace,
			sessionManager: { getSessionId: () => "omp-sess-3" },
		};

		// Multi-path read via event.details.displayReadTargets
		await host.emit(
			"tool_result",
			{
				toolName: "read",
				input: { path: "ignored.md" },
				details: {
					displayReadTargets: [
						"skill://dotnet-skills/index.md:1-20",
						"skill://dotnet-skills/dotnet.md",
					],
				},
			},
			ctx,
		);

		// Multi-path read via semicolon-delimited input.path
		await host.emit(
			"tool_result",
			{
				toolName: "read",
				input: {
					path: `${path.join(root, "core-language/index.md")}; ${path.join(root, "core-language/csharp-async/guide.md")}`,
				},
			},
			ctx,
		);

		// Bash read with input.cwd and relative cd tracking
		await host.emit(
			"tool_result",
			{
				toolName: "bash",
				input: {
					cwd: root,
					command: "cd core-language/dotnet-timezone && cat references/code-patterns.md",
				},
			},
			ctx,
		);

		// Bash read with event.details.cwd already resolved (should not double-apply relative cd)
		await host.emit(
			"tool_result",
			{
				toolName: "bash",
				input: {
					command: "cd testing-quality && cat guide.md",
				},
				details: {
					cwd: path.join(root, "apis-cli", "system-commandline-cli"),
				},
			},
			ctx,
		);

		const lines = fs
			.readFileSync(path.join(logDir, "usage.jsonl"), "utf8")
			.trim()
			.split("\n")
			.map((l) => JSON.parse(l) as Record<string, unknown>);

		expect(lines).toEqual([
			expect.objectContaining({ event: "index_read", target: "index.md", project: nonDotnetWorkspace }),
			expect.objectContaining({ event: "baseline_read", target: "dotnet.md", project: nonDotnetWorkspace }),
			expect.objectContaining({ event: "index_read", target: "core-language/index.md", project: nonDotnetWorkspace }),
			expect.objectContaining({
				event: "guide_read",
				target: "core-language/csharp-async/guide.md",
				project: nonDotnetWorkspace,
			}),
			expect.objectContaining({
				event: "reference_read",
				target: "core-language/dotnet-timezone/references/code-patterns.md",
				project: nonDotnetWorkspace,
			}),
			expect.objectContaining({
				event: "guide_read",
				target: "apis-cli/system-commandline-cli/guide.md",
				project: nonDotnetWorkspace,
			}),
		]);
	});
});
