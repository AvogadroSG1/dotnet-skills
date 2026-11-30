# MCP Servers in C#

End-to-end lifecycle for building, debugging, testing, and publishing Model Context Protocol (MCP) servers with the official C# SDK.

## Topic Guides

* [C# MCP Server Creation](mcp-csharp-create/guide.md) — Scaffold MCP servers with `dotnet new mcpserver`, implement tools/prompts/resources, and configure stdio or HTTP transport. `tags: mcp, csharp, dotnet, server, stdio, http, sdk`
  * Deep references: [api-patterns](mcp-csharp-create/references/api-patterns.md), [transport-config](mcp-csharp-create/references/transport-config.md)
* [C# MCP Server Debugging](mcp-csharp-debug/guide.md) — Run and debug C# MCP servers locally in VS Code or Visual Studio, inspect protocol traffic with MCP Inspector, and configure logging. `tags: mcp, csharp, dotnet, debugging, mcp-inspector, ide, logging`
  * Deep references: [ide-config](mcp-csharp-debug/references/ide-config.md), [mcp-inspector](mcp-csharp-debug/references/mcp-inspector.md)
* [C# MCP Server Testing](mcp-csharp-test/guide.md) — Unit test MCP tools, run in-memory MCP client/server integration tests and `WebApplicationFactory` HTTP tests, and author tool evaluations. `tags: mcp, csharp, dotnet, testing, integration-tests, evaluations`
  * Deep references: [evaluations](mcp-csharp-test/references/evaluations.md), [test-patterns](mcp-csharp-test/references/test-patterns.md)
* [C# MCP Server Publishing](mcp-csharp-publish/guide.md) — Package stdio servers as NuGet tools, containerize HTTP servers for Docker/Azure Container Apps/App Service, and publish to the MCP Registry. `tags: mcp, csharp, dotnet, nuget, docker, azure, deployment, registry`
  * Deep references: [docker-azure](mcp-csharp-publish/references/docker-azure.md), [mcp-registry](mcp-csharp-publish/references/mcp-registry.md), [nuget-packaging](mcp-csharp-publish/references/nuget-packaging.md)
