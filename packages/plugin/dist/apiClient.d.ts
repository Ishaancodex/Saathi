import { FeedbackRequest, FeedbackResponse, LogCannedRequest, LogCannedResponse, MatchedAnswer, QueryRequest, QueryResponse, SuggestRequest, SuggestResponse } from '@ask-saathi/shared-types';

export declare class AskSaathiApiClient {
    private readonly baseUrl;
    constructor(baseUrl: string);
    query(request: QueryRequest): Promise<QueryResponse>;
    feedback(request: FeedbackRequest): Promise<FeedbackResponse>;
    suggest(request: SuggestRequest, signal?: AbortSignal): Promise<SuggestResponse>;
    getKbEntry(id: string): Promise<MatchedAnswer | null>;
    logCanned(request: LogCannedRequest): Promise<LogCannedResponse>;
}
