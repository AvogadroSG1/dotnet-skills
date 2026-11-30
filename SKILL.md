---
name: dotnet-skills
description: "Progressively disclosed C# / .NET engineering knowledge base covering personal baseline conventions plus 15 topic guides across async, XML docs, design patterns, timezones, NUnit/test frameworks, ASP.NET Minimal APIs, System.CommandLine CLIs, C# MCP servers, MSBuild Server, and OpenTelemetry. Use whenever writing, reviewing, debugging, testing, or architecting C# / .NET code or project config (`*.cs`, `*.csproj`, `*.sln`, `*.slnx`, `Directory.Packages.props`, `global.json`). Loads as a lightweight table of contents — open only the matching Category Index and Topic Guide."
paths:
  - "**/*.cs"
  - "**/*.csproj"
  - "**/*.sln"
  - "**/*.slnx"
  - "global.json"
  - "Directory.Build.props"
  - "Directory.Build.targets"
  - "Directory.Packages.props"
  - "nuget.config"
  - "NuGet.Config"
---

# .NET Skills Router

This is a **progressive-disclosure** C# / .NET knowledge bundle (OKF v0.3, canonical root at [index.md](index.md)). Do **not** load multiple guides upfront — follow the 3-step funnel:

1. **Check precedence first**: Project-declared conventions > [Baseline Guide](dotnet.md) (personal defaults) > specialized Topic Guide. Load [dotnet.md](dotnet.md) when editing C# / .NET code in a repo without explicit style rules.
2. **Pick 1–2 matching categories below** using the tags and descriptions; ignore unrelated categories.
3. **Open that Category Index**, then read **only** the specific `guide.md` (or deep `references/*.md`) needed for the task.

## Categories

* [Core Language & Design](core-language/index.md) — C# async/await best practices, XML documentation comments, design pattern reviews, and production-safe .NET timezone handling. `tags: csharp, async, docs, design-patterns, timezone, nodatime`
* [Testing & Quality](testing-quality/index.md) — NUnit unit and data-driven test conventions plus cross-framework test detection and smell patterns for MSTest, xUnit, NUnit, and TUnit. `tags: testing, nunit, xunit, mstest, tunit, assertions`
* [APIs & CLI](apis-cli/index.md) — ASP.NET Core Minimal APIs with OpenAPI, secure file uploads, and `System.CommandLine` v2.x CLI command architectures. `tags: aspnet, minimal-api, openapi, file-upload, cli, system-commandline`
* [MCP Servers in C#](mcp-servers/index.md) — Creating, debugging, testing, and publishing C# Model Context Protocol servers with the official SDK, MCP Inspector, NuGet, Docker, and Azure. `tags: mcp, csharp, stdio, http, mcp-inspector, nuget, docker, azure`
* [Build & Observability](build-observability/index.md) — Incremental CLI build acceleration with MSBuild Server (`MSBUILDUSESERVER=1`) and ASP.NET Core OpenTelemetry tracing, metrics, and OTLP export. `tags: msbuild, build-performance, opentelemetry, tracing, metrics, otlp`
