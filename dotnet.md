---
type: Baseline Guide
title: "C# / .NET Guidelines (Personal Defaults)"
description: "Personal default C# and .NET language, hexagonal architecture, testing, dependency, configuration, DI, ErrorOr, and audit/security conventions when a project does not declare its own."
tags: [dotnet, csharp, baseline, defaults, style, hexagonal, testing, erroror]
status: stable
---

# C# / .NET Guidelines (Personal Defaults)

Load only when editing C# and .NET source or project configuration. These are Peter's defaults where the project has no explicit convention. Preserve the project's declared formatter, linter, dependency manager, test framework and CI contract; this guide alone does not authorize installing tools or migrating a project. Apply service-specific configuration and runtime recommendations only when that kind of application is in scope.

## Language Features

### Types and Data
- SHOULD use `record` over `class` for immutable data models
- SHOULD use `required` properties over constructor injection for DTOs/records
- SHOULD enable nullable reference types (`<Nullable>enable</Nullable>`)
- SHOULD prefer `init` setters for immutable properties
- SHOULD use pattern matching where it improves readability

### Visibility and Encapsulation
- SHOULD use the lowest visibility modifiers possible
  - Prefer: `private` > `internal` > `protected internal` > `protected` > `public`
- SHOULD use `file`-scoped types for implementation details
- SHOULD use file-scoped namespaces (`namespace Foo;` not `namespace Foo { }`)

### Async/Await
- **MUST** use `async`/`await` for I/O-bound operations
- **MUST NOT** use `.Result` or `.Wait()` on tasks (causes deadlocks)
- SHOULD use `ConfigureAwait(false)` in library code
- SHOULD suffix async methods with `Async`

## Project Structure

### Solution Organization
- SHOULD organize code into small, focused projects that separate concerns
- **MUST NOT** create circular dependencies between projects
- **MUST NOT** create "god" projects with catch-all shared utilities
- **MUST NOT** use `#region` directives
- SHOULD use the Ports & Adapters (Hexagonal) pattern:
  - Within an application define:
    - `Models/` containing the domain models
    - `Ports/` containing interfaces describing each port
    - `Adapters/` containing a folder per port with the implementations of that port
    - Models required for talking to an API or a database go under the specific adapter folder
  - For API projects, follow REST patterns
- Applications go under `src/`, tests under `tests/`

### Naming Conventions

| Element | Pattern | Example |
|---|---|---|
| Projects | `{SolutionName}.{Domain}.{Application}` | `MyApp.Billing.IngestionWorker`, `MyApp.Catalog.WebApi` |
| Ports | Role-based, `I{Role}` | `IRetrieveInventory`, `IStoreDocument` |
| Adapters | Technology-based, `{Role}In{Technology}` | `StoreDocumentsInBlobStorage`, `RetrieveInventoryFromPostgres` |
| Async methods | `{Name}Async` | `GetUserAsync` |
| Test projects | `{ProjectName}.Tests.{TestType}` | `MyApp.Domain.Tests.Unit`, `MyApp.Domain.Tests.Integration`, `MyApp.Domain.Tests.EndToEnd` |

### Identifiers
- SHOULD use UUIDv7 as the default identifier strategy
- SHOULD use `Guid.CreateVersion7()` (native .NET 9+)
- SHOULD NOT use auto-increment integers for distributed systems

## Testing

### Framework and Style
- PREFER **xUnit** as the testing framework
- SHOULD use **FluentAssertions** for readable assertions
- SHOULD prefer stubs over mocks
- SHOULD use **NSubstitute** for mocking when mocks are needed
- SHOULD follow Arrange-Act-Assert (AAA) and Behavior-Driven Development (BDD) patterns

### Unit & Integration Tests
- File/class naming: `{ClassName}Tests.cs`
- Method naming: `{MethodName}_{Scenario}_{ExpectedResult}` with xUnit `[Fact]`

```csharp
[Fact]
public void Parse_ValidJson_ReturnsEvidenceLog()
{
    var json = "{ ... }";

    var result = _parser.Parse(json);

    result.Should().NotBeNull();
}
```

### Behavior-Driven Contract Tests (BDD)
- File/class naming: `When{Action}.cs`
- Method naming: `Given{Scenario}_{ExpectedResult}` with xUnit `[Fact]`
- Prefer setup methods (`Given*` / `When*`) over inlining and the builder pattern for test objects

```csharp
public sealed class WhenParsingJson
{
    [Fact]
    public void GivenValidJson_ReturnsEvidenceLog()
    {
        var json = GivenValidJson();

        var result = WhenParsing(json);

        result.Should().NotBeNull();
    }

    private string GivenValidJson() => "{ ... }";

    private object WhenParsing(string json) => _parser.Parse(json);
}
```

### Coverage
- **MUST** have tests for all business logic
- SHOULD have integration tests for external boundaries
- MAY skip tests for trivial code (simple mappings, pass-through)

## Audit/Security + Coverage

- SHOULD use `StyleCop.Analyzers` to enforce style and design rules that the formatter does not cover
- **MUST** use `dotnet format` to normalize code style and formatting before review or release
- SHOULD use `coverlet` when collecting coverage for testable code paths
- SHOULD use `dotnet list package --vulnerable` to audit NuGet dependencies for known security vulnerabilities
- SHOULD keep formatting, coverage, and vulnerability checks in the same quality gate family as tests

## Dependencies

### Package Management
- SHOULD use Central Package Management (`Directory.Packages.props`)
- **MUST** pin package versions explicitly
- SHOULD audit packages for security vulnerabilities regularly

### Recommended Packages

| Purpose | Package |
|---|---|
| CLI | `Spectre.Console` |
| JSON | `System.Text.Json` (prefer over Newtonsoft) |
| YAML | `YamlDotNet` |
| Logging | `Microsoft.Extensions.Logging` |
| DI | `Microsoft.Extensions.DependencyInjection` |
| Result Pattern | `ErrorOr` |
| OpenTelemetry | `OpenTelemetry.Extensions.Hosting` |
| Testing | `xUnit`, `FluentAssertions`, `NSubstitute` |
| Validation | `FluentValidation` |

## Configuration

### Settings Pattern
- SHOULD use `IOptions<T>` pattern for configuration
- SHOULD use strongly-typed configuration classes/records
- **MUST NOT** hardcode configuration values
- Configuration files SHOULD be YAML (converted to `IConfiguration`)

```csharp
public sealed record AppConfig
{
    public const string Section = nameof(AppConfig); // Use for configuration.GetSection()

    public required string Name { get; init; }
    public required string ConnectionString { get; init; }
    public required IReadOnlyList<FeatureConfig> Features { get; init; }
}
```

## Dependency Injection

- SHOULD use dependency injection for all services
- SHOULD use `Microsoft.Extensions.DependencyInjection` as the DI container
- SHOULD register dependencies in a dedicated `DependencyRegistration.cs` class wired from the composition root (e.g., `Program.cs`)
- SHOULD prefer constructor injection over property injection
- SHOULD use appropriate lifetimes: `Singleton`, `Scoped`, `Transient`

## Error Handling

- SHOULD use the Result pattern over exceptions for expected failures
- SHOULD use **ErrorOr** for Result pattern implementation
- **MUST** use exceptions for unexpected/exceptional conditions
- SHOULD create domain-specific exception types when needed
- **MUST NOT** swallow exceptions silently

### Result Pattern Example

```csharp
using ErrorOr;

public async Task<ErrorOr<User>> GetUserAsync(Guid id)
{
    if (id == Guid.Empty)
        return Error.Validation("InvalidId", "User ID cannot be empty");

    var user = await _repository.FindAsync(id);
    if (user is null)
        return Error.NotFound("UserNotFound", $"User {id} not found");

    return user;
}

// Usage with Match
var result = await _service.GetUserAsync(id);
return result.Match(
    success => Ok(success),
    errors => HandleErrors(errors));

// Usage with IsError
if (result.IsError)
{
    _logger.LogWarning("Operation failed: {Errors}", result.Errors);
    return;
}
var user = result.Value;
```

## Code Style

### General
- SHOULD use expression-bodied members for simple operations
- SHOULD use target-typed `new()` when the type is obvious
- SHOULD prefer `var` when the type is obvious from context
- **MUST NOT** use `var` when the type is not obvious

### Example Record

```csharp
namespace MyApp.Domain.Models;

public sealed record Signal
{
    public required string Category { get; init; }
    public required Severity Severity { get; init; }
    public required string VerbatimQuote { get; init; }
    public required string Speaker { get; init; }
    public required string SpeakerRole { get; init; }
    public required string ExecutiveAnalysis { get; init; }
    public required string SourceLink { get; init; }
    public string? RelatedContext { get; init; }
}

public enum Severity { Low, Medium, High }
```

### Example Port, Adapter, and Use Case

Port:

```csharp
namespace MyApp.Application.Ports;

public interface ICreateUser
{
    Task<User> CreateUserAsync(CreateUserRequest request, CancellationToken cancellationToken);
}
```

Adapter:

```csharp
namespace MyApp.Application.Adapters;

internal sealed class CreateUserInPostgres(NpgsqlConnection connection) : ICreateUser
{
    public async Task<User> CreateUserAsync(CreateUserRequest request, CancellationToken cancellationToken)
    {
        const string insertQuery = "INSERT INTO users(name, avatarUrl) VALUES(@name, @avatarUrl) RETURNING *";
        return await connection.QuerySingleAsync<User>(
            insertQuery,
            new { name = request.Name, avatarUrl = request.AvatarUrl });
    }
}
```

Use case:

```csharp
namespace MyApp.Application.UseCases;

internal sealed class CreateUserUseCase(ICreateUser createUser)
{
    public async Task<ErrorOr<User>> ExecuteAsync(CreateUserRequest request, CancellationToken cancellationToken)
    {
        if (!request.IsValid)
        {
            return Error.Validation("request", "Reason why request is invalid");
        }

        return await createUser.CreateUserAsync(request, cancellationToken);
    }
}
```
