# Smart Notes CLI

Milestone 1 implementation: TypeScript CLI + SQLite note CRUD.

## Setup

```bash
npm install
npm run build
```

## Usage

```bash
npm run dev -- add -t "Internship" -c "Learned a lot about APIs"
npm run dev -- list
npm run dev -- view 1
npm run dev -- delete 1
```

## Architecture

- `src/cli`: command parsing and terminal output
- `src/app`: use cases (application orchestration)
- `src/domain`: entities + repository contracts
- `src/infra`: SQLite database and repository implementation
- `src/shared`: config and common errors
