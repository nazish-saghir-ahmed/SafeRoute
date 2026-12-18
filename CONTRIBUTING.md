# Contributing to SafeRoute

Thank you for your interest in contributing to **SafeRoute**!

## Getting Started

1. Fork the repository and clone your fork locally:
   ```bash
   git clone https://github.com/nazish-saghir-ahmed/SafeRoute.git
   cd SafeRoute
   ```
2. Create a feature or fix branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
3. Build and verify the project using Java 17 and Maven:
   ```bash
   mvn clean compile
   ```

## Code Style & Guidelines

- Follow standard Java 17 conventions and keep classes, methods, and packages organized under `com.saferoute`.
- Preserve existing API contracts and validation annotations in controllers and request models.
- Keep commits focused and use clear, conventional commit messages (e.g., `feat:`, `fix:`, `docs:`, `chore:`).
- Update or add tests when introducing new routing or incident-handling behavior.

## Submitting a Pull Request

1. Ensure the project compiles cleanly with `mvn -B compile`.
2. Fill out the pull request template with a summary of your changes and how they were tested.
3. Reference any related issues (e.g., `Closes #12`).
