# Smart Notes CLI

Milestone 5 implementation: TypeScript CLI + SQLite note CRUD + indexing + semantic retrieval + OpenAI answer generation.

## Setup

```bash
npm install
cp .env.example .env
# set OPENAI_API_KEY in .env
npm run build
```

## Usage

```bash
npm run dev -- add -t "Internship" -c "I worked on APIs, SQL migrations, and testing."
npm run dev -- list
npm run dev -- view 1
npm run dev -- reindex
npm run dev -- reindex --note-id 1
npm run dev -- search "what did I write about SQL?" -k 3 --min-score 0.2
npm run dev -- search "what did I write about SQL?" -k 5 --no-dedup-by-note
npm run dev -- ask "what did I write about SQL work?" -k 3 --show-context --min-score 0.2
npm run dev -- search "internship sql" -k 3 --json
npm run dev -- ask "what did I write about internship and sql?" -k 3 --json
npm run dev -- eval --file eval/eval-set.json -k 3 --json
npm run dev -- delete 1
```

## Configuration

- `SMART_NOTES_PROVIDER=openai|local`
- `OPENAI_API_KEY` required when provider is `openai`
- `OPENAI_EMBEDDING_MODEL` default: `text-embedding-3-small`
- `OPENAI_CHAT_MODEL` default: `gpt-4.1-mini`
- `SMART_NOTES_DB_PATH` default: `./smart-notes.db`

## What Milestone 2 Adds

- `note_chunks` table: stores chunked slices of each note.
- `chunk_embeddings` table: stores an embedding vector per chunk.
- Automatic indexing during `add`.
- `reindex` command for rebuilding index state.

## What Milestone 3 Adds

- `search` command for natural-language retrieval over chunk embeddings.
- Cosine-similarity ranking of query embedding vs chunk embeddings.
- Top-k retrieval output with note/chunk references and scores.

## What Milestone 4 Adds

- `ask` command for grounded answer generation from retrieved chunks.
- Prompt template with strict grounding instructions.
- Streaming token output in CLI.
- Source reporting after final answer.

## What Milestone 5 Adds

- Real OpenAI embeddings for note chunks and user queries.
- Real OpenAI streamed chat generation for `ask`.
- Provider-based wiring (`openai` or `local`) without changing use cases.
- Retrieval controls:
  - `minScore` filtering (default `0.15`)
  - per-note dedup enabled by default
  - optional context preview via `ask --show-context`
- Structured JSON outputs:
  - `search --json`
  - `ask --json`
- Evaluation harness:
  - `eval --file <dataset.json>`
  - aggregate metrics: `hit@k`, `MRR`

## Eval Dataset Format

Use either an array or `{ \"cases\": [...] }` with this shape:

```json
{
  "id": "optional-case-id",
  "query": "what did I write about ...",
  "expectedNoteIds": [1, 4]
}
```

## Architecture

- `src/cli`: command parsing and terminal output
- `src/app`: use cases and orchestration
- `src/domain`: entities + repository contracts
- `src/infra`: SQLite and indexing implementations
- `src/shared`: config and shared errors

## Milestone Notes

- If you switch embedding model/provider, run `reindex` so stored vectors match query vectors.
- `local` provider remains available for offline development/testing.
