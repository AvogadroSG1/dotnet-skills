---
okf_version: "0.3"
title: ".NET Skills Knowledge Bundle"
description: "Progressively disclosed C# / .NET engineering guidance: personal baseline defaults plus 15 topic guides organized into 5 domains. Open only the category and guide relevant to the current .NET task."
license: MIT
---

# Baseline

* [C# / .NET Guidelines (Personal Defaults)](dotnet.md) — Personal C# / .NET language, hexagonal architecture, testing, dependency, configuration, DI, ErrorOr, and audit/security defaults. **Precedence:** project-declared conventions → [Baseline Guide](dotnet.md) → specialized Topic Guide. `tags: baseline, defaults, style, hexagonal, testing, erroror`

# Categories

Open **only** the category that matches your current task; ignore the rest.

* [Core Language & Design](core-language/index.md) — C# async/await best practices, XML documentation comments, design pattern reviews, and production-safe .NET timezone handling. `tags: csharp, async, docs, design-patterns, timezone, nodatime`
* [Testing & Quality](testing-quality/index.md) — NUnit unit and data-driven test conventions plus cross-framework test detection and smell patterns for MSTest, xUnit, NUnit, and TUnit. `tags: testing, nunit, xunit, mstest, tunit, assertions`
* [APIs & CLI](apis-cli/index.md) — ASP.NET Core Minimal APIs with OpenAPI, secure file uploads, and `System.CommandLine` v2.x CLI command architectures. `tags: aspnet, minimal-api, openapi, file-upload, cli, system-commandline`
* [MCP Servers in C#](mcp-servers/index.md) — Creating, debugging, testing, and publishing C# Model Context Protocol servers with the official SDK, MCP Inspector, NuGet, Docker, and Azure. `tags: mcp, csharp, stdio, http, mcp-inspector, nuget, docker, azure`
* [Build & Observability](build-observability/index.md) — Incremental CLI build acceleration with MSBuild Server (`MSBUILDUSESERVER=1`) and ASP.NET Core OpenTelemetry tracing, metrics, and OTLP export. `tags: msbuild, build-performance, opentelemetry, tracing, metrics, otlp`
