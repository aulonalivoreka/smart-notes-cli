import { SearchNotesUseCase } from "./SearchNotesUseCase";

export interface EvalCaseInput {
  id?: string;
  query: string;
  expectedNoteIds: number[];
}

export interface EvalCaseResult {
  id?: string;
  query: string;
  expectedNoteIds: number[];
  retrievedNoteIds: number[];
  hit: boolean;
  reciprocalRank: number;
  firstMatchRank: number | null;
}

export interface EvaluateRetrievalResult {
  totalCases: number;
  hitAtK: number;
  meanReciprocalRank: number;
  topK: number;
  minScore: number;
  dedupByNote: boolean;
  results: EvalCaseResult[];
}

export class EvaluateRetrievalUseCase {
  constructor(private readonly searchNotesUseCase: SearchNotesUseCase) {}

  async execute(input: {
    cases: EvalCaseInput[];
    topK: number;
    minScore?: number;
    dedupByNote?: boolean;
  }): Promise<EvaluateRetrievalResult> {
    const results: EvalCaseResult[] = [];

    for (const evalCase of input.cases) {
      const search = await this.searchNotesUseCase.execute({
        query: evalCase.query,
        topK: input.topK,
        minScore: input.minScore,
        dedupByNote: input.dedupByNote
      });

      const retrievedNoteIds = Array.from(new Set(search.matches.map((match) => match.noteId)));
      const firstMatchRank = getFirstMatchRank(retrievedNoteIds, evalCase.expectedNoteIds);

      results.push({
        id: evalCase.id,
        query: evalCase.query,
        expectedNoteIds: evalCase.expectedNoteIds,
        retrievedNoteIds,
        hit: firstMatchRank !== null,
        reciprocalRank: firstMatchRank ? 1 / firstMatchRank : 0,
        firstMatchRank
      });
    }

    const totalCases = results.length;
    const hitCount = results.filter((result) => result.hit).length;
    const reciprocalRankSum = results.reduce((sum, result) => sum + result.reciprocalRank, 0);

    return {
      totalCases,
      hitAtK: totalCases === 0 ? 0 : hitCount / totalCases,
      meanReciprocalRank: totalCases === 0 ? 0 : reciprocalRankSum / totalCases,
      topK: input.topK,
      minScore: input.minScore ?? 0.15,
      dedupByNote: input.dedupByNote ?? true,
      results
    };
  }
}

function getFirstMatchRank(retrieved: number[], expected: number[]): number | null {
  const expectedSet = new Set(expected);

  for (let i = 0; i < retrieved.length; i += 1) {
    if (expectedSet.has(retrieved[i])) {
      return i + 1;
    }
  }

  return null;
}
