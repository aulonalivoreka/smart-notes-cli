# Smart Notes CLI

Smart Notes CLI is a personal knowledge base you can query in natural language.
It stores notes locally in SQLite, indexes them as chunks + embeddings, retrieves relevant context with cosine similarity, and generates grounded answers with source attribution.

## Core Features

- Note management: add, list, view, delete
- Local persistence with SQLite
- Automatic indexing pipeline (chunking + embeddings)
- Semantic retrieval (`search`) with ranking controls
- Grounded Q&A (`ask`) with streaming output
- Optional OpenAI provider for real embeddings + generation
- Structured JSON output for automation
- Retrieval evaluation harness with `hit@k` and `MRR`

## Architecture

- `src/cli`: command parsing and terminal output
- `src/app`: use cases and orchestration logic
- `src/domain`: entities and repository contracts
- `src/infra`: SQLite + provider adapters (local/OpenAI)
- `src/shared`: config and shared error types

Design pattern used: ports/adapters (interfaces in app layer, concrete implementations in infra), so providers can be swapped without rewriting use cases.

## Installation

```bash
npm install
cp .env.example .env
npm run build
```

## Configuration

Environment variables:

- `SMART_NOTES_PROVIDER=openai|local` (default: `openai`)
- `SMART_NOTES_DB_PATH` (default: `./smart-notes.db`)
- `OPENAI_API_KEY` (required when provider is `openai`)
- `OPENAI_EMBEDDING_MODEL` (default: `text-embedding-3-small`)
- `OPENAI_CHAT_MODEL` (default: `gpt-4.1-mini`)

### Local Mode (No API Cost)

Set:

```env
SMART_NOTES_PROVIDER=local
```

### OpenAI Mode

Set:

```env
SMART_NOTES_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_CHAT_MODEL=gpt-4.1-mini
```

Important: if you change provider or embedding model, run `reindex`.

## Quick Start

```bash
npm run dev -- add -t "Internship" -c "I worked on APIs and SQL migrations."
npm run dev -- reindex
npm run dev -- search "what did I write about SQL?" -k 3
npm run dev -- ask "what did I write about internship and sql?" -k 3 --show-context
```

## Command Reference

- `add -t <title> -c <content>`: create a note and index it
- `list`: list notes
- `view <id>`: show one note
- `delete <id>`: delete one note
- `reindex [--note-id <id>]`: rebuild index for all or one note
- `search <query> [options]`: semantic retrieval
- `ask <question> [options]`: grounded answer generation
- `eval --file <path> [options]`: evaluate retrieval quality

### Search/Ask Options

- `-k, --top-k <number>`: retrieval depth
- `--min-score <number>`: minimum cosine score (default `0.15`)
- `--no-dedup-by-note`: allow multiple chunks from same note
- `--json`: machine-readable output

`ask` additional option:

- `--show-context`: print retrieved chunks before answer generation

## JSON Output

Examples:

```bash
npm run dev -- search "internship sql" -k 3 --json
npm run dev -- ask "what did I write about internship and sql?" -k 3 --json
npm run dev -- eval --file eval/eval-set.json -k 3 --json
```

Returned objects include query parameters, ranked sources, and metrics/results for evaluation.

## Evaluation Harness

Run evaluation:

```bash
npm run dev -- eval --file eval/eval-set.json -k 5
```

Metrics:

- `hit@k`: fraction of queries where at least one expected note appears in top-k
- `MRR`: mean reciprocal rank of first relevant match

### Eval Dataset Format

Use either an array or `{ "cases": [...] }`:

```json
{
  "cases": [
    {
      "id": "optional-case-id",
      "query": "what did I write about ...",
      "expectedNoteIds": [1, 4]
    }
  ]
}
```

## Development Notes

- `npm run dev` uses `tsx`
- If `tsx` has local environment issues, use compiled runtime:

```bash
npm run build
node dist/main.js <command>
```

## Privacy and Data

- Notes are stored locally in `smart-notes.db` by default
- `.env` should remain private and never be committed with real keys
