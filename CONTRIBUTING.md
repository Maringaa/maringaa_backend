# Contributing to Maringa Backend

Thank you for contributing to Maringa's core NestJS backend and double-entry ledger engine!

## Prerequisites

- Node.js `>= 20` and `npm`
- PostgreSQL (for local database persistence)

## Development Workflow

1. **Fork & Clone** the repository and create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-change
   ```
2. **Install Dependencies & Configure Env**:
   ```bash
   npm install
   cp .env.example .env
   ```
3. **Run Linter, Tests & Build**:
   ```bash
   npm run lint
   npm test
   npm run build
   ```

## Pull Request Guidelines

- Keep PRs focused on a single issue or feature.
- Reference the related GitHub issue (e.g., `Closes #12`).
- Preserve double-entry accounting invariants and idempotency guarantees.
- Add or update Jest unit/e2e tests for any new endpoints or service logic.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](./LICENSE).
