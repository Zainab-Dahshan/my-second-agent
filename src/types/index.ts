export interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: number;
}

export interface Conversation {
    id: string;
    messages: Message[];
    metadata: ConversationMetadata;
}

export interface ConversationMetadata {
    createdAt: number;
    lastUpdated: number;
    userInfo?: UserInfo;
    contextSize: number;
}

export interface UserInfo {
    id: string;
    preferences?: UserPreferences;
}

export interface UserPreferences {
    language?: string;
    model?: string;
    temperature?: number;
}

export interface AIResponse {
    content: string;
    metadata: ResponseMetadata;
}

export interface ResponseMetadata {
    timestamp: number;
    processingTime: number;
    tokensUsed?: number;
    model?: string;
}

export interface AgentConfig {
    maxContextLength: number;
    temperature: number;
    topP: number;
    modelName: string;
}

export interface GeminiResponse {
    text: string;
    success: boolean;
    error?: string;
    metadata?: ResponseMetadata;
}