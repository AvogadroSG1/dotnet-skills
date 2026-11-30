# Core Language & Design

Idiomatic C# / .NET async programming, XML documentation, design pattern reviews, and production-safe timezone handling.

## Topic Guides

* [C# Async Programming Best Practices](csharp-async/guide.md) — `Async` naming, `Task`/`ValueTask` return types, `ConfigureAwait`, cancellation, and avoiding sync-over-async deadlocks. `tags: csharp, async, await, task, valuetask, concurrency`
* [C# Documentation Best Practices](csharp-docs/guide.md) — XML documentation comments (`<summary>`, `<remarks>`, `<param>`, `<returns>`, `<exception>`, `<example>`, `<see>`) for public and internal APIs. `tags: csharp, docs, xml-comments, documentation, api-docs`
* [.NET/C# Design Pattern Review](dotnet-design-pattern-review/guide.md) — Architectural review checklist for Command, Factory, Dependency Injection, Repository, Provider, and Resource patterns. `tags: dotnet, csharp, design-patterns, architecture, code-review, di`
* [.NET Timezone](dotnet-timezone/guide.md) — `TimeZoneInfo`, `DateTimeOffset`, NodaTime, UTC conversion, DST transitions, and cross-platform Windows/IANA timezone IDs. `tags: dotnet, csharp, timezone, datetimeoffset, nodatime, dst, iana`
  * Deep references: [code-patterns](dotnet-timezone/references/code-patterns.md), [timezone-index](dotnet-timezone/references/timezone-index.md)
