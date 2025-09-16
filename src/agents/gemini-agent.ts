import { GoogleGenerativeAI } from "@google/generative-ai";
import { 
    Message, 
    Conversation, 
    ConversationMetadata, 
    UserInfo, 
    AIResponse, 
    ResponseMetadata, 
    AgentConfig,
    GeminiResponse 
} from "../types";
import { validateApiKey, sanitizeInput, generateId } from "../utils/helpers";

export class GeminiAgent {
    private model: any;
    private conversations: Map<string, Conversation>;
    private config: AgentConfig;

    constructor(userId?: string, userPreferences?: any) {
        const apiKey = validateApiKey(process.env.GEMINI_API_KEY);
        const genAI = new GoogleGenerativeAI(apiKey);
        
        this.config = {
            maxContextLength: 10,
            temperature: 0.7,
            topP: 0.9,
            modelName: "gemini-pro"
        };

        // Apply user preferences if provided
        if (userPreferences) {
            this.applyUserPreferences(userPreferences);
        }

        this.model = genAI.getGenerativeModel({ 
            model: this.config.modelName,
            generationConfig: {
                temperature: this.config.temperature,
                topP: this.config.topP,
                maxOutputTokens: 2048,
            }
        });

        this.conversations = new Map();
        
        // Initialize default conversation if userId provided
        if (userId) {
            this.createConversation(userId);
        }
    }

    /**
     * Creates a new conversation for a user
     * @param userId The user identifier
     * @returns The created conversation ID
     */
    createConversation(userId: string): string {
        const conversationId = generateId();
        const now = Date.now();

        const conversation: Conversation = {
            id: conversationId,
            messages: [],
            metadata: {
                createdAt: now,
                lastUpdated: now,
                userInfo: { id: userId },
                contextSize: 0
            }
        };

        this.conversations.set(conversationId, conversation);
        return conversationId;
    }

    /**
     * Generates a response using Gemini AI with conversation context
     * @param prompt The user's input message
     * @param conversationId The conversation ID to maintain context
     * @returns Promise resolving to an AIResponse object
     */
    async generateResponse(prompt: string, conversationId?: string): Promise<GeminiResponse> {
        const startTime = Date.now();
        
        try {
            const cleanPrompt = sanitizeInput(prompt);
            
            if (!cleanPrompt) {
                return {
                    text: "",
                    success: false,
                    error: "Prompt cannot be empty after sanitization"
                };
            }

            let conversation: Conversation | undefined;
            if (conversationId) {
                conversation = this.conversations.get(conversationId);
            }

            // Create new conversation if none exists
            if (!conversation) {
                const newConversationId = this.createConversation('anonymous');
                conversation = this.conversations.get(newConversationId);
                conversationId = newConversationId;
            }

            // Add user message to conversation
            this.addMessageToConversation(conversationId!, {
                role: 'user',
                content: cleanPrompt,
                timestamp: Date.now()
            });

            // Generate context-aware prompt
            const contextPrompt = this.buildContextPrompt(cleanPrompt, conversation!);

            const result = await this.model.generateContent(contextPrompt);
            const response = await result.response;
            const text = response.text();

            const processingTime = Date.now() - startTime;

            // Add AI response to conversation
            this.addMessageToConversation(conversationId!, {
                role: 'assistant',
                content: text,
                timestamp: Date.now()
            });

            const metadata: ResponseMetadata = {
                timestamp: Date.now(),
                processingTime,
                model: this.config.modelName,
                tokensUsed: this.estimateTokens(text) // You might want to get actual tokens from API response
            };

            return {
                text,
                success: true,
                metadata
            };
        } catch (error: any) {
            console.error('Error generating response:', error);
            return {
                text: "",
                success: false,
                error: error.message || 'Unknown error occurred',
                metadata: {
                    timestamp: Date.now(),
                    processingTime: Date.now() - startTime,
                    model: this.config.modelName
                }
            };
        }
    }

    /**
     * Adds a message to a conversation
     * @param conversationId The conversation ID
     * @param message The message to add
     */
    private addMessageToConversation(conversationId: string, message: Message): void {
        const conversation = this.conversations.get(conversationId);
        if (conversation) {
            conversation.messages.push(message);
            
            // Maintain context length
            if (conversation.messages.length > this.config.maxContextLength) {
                conversation.messages = conversation.messages.slice(-this.config.maxContextLength);
            }
            
            conversation.metadata.lastUpdated = Date.now();
            conversation.metadata.contextSize = conversation.messages.length;
        }
    }

    /**
     * Builds a context-aware prompt from conversation history
     * @param currentPrompt The current user prompt
     * @param conversation The conversation object
     * @returns The context-enhanced prompt
     */
    private buildContextPrompt(currentPrompt: string, conversation: Conversation): string {
        if (conversation.messages.length <= 1) {
            return currentPrompt;
        }

        const historyContext = conversation.messages
            .slice(0, -1) // Exclude the current prompt
            .map(message => `${message.role}: ${message.content}`)
            .join('\n');

        return `Conversation context:\n${historyContext}\n\nCurrent message: ${currentPrompt}\n\nAssistant:`;
    }

    /**
     * Gets a conversation by ID
     * @param conversationId The conversation ID
     * @returns The conversation object or undefined
     */
    getConversation(conversationId: string): Conversation | undefined {
        return this.conversations.get(conversationId);
    }

    /**
     * Gets all conversations for a user
     * @param userId The user ID
     * @returns Array of conversations
     */
    getUserConversations(userId: string): Conversation[] {
        return Array.from(this.conversations.values()).filter(
            conv => conv.metadata.userInfo?.id === userId
        );
    }

    /**
     * Clears a conversation
     * @param conversationId The conversation ID to clear
     */
    clearConversation(conversationId: string): void {
        const conversation = this.conversations.get(conversationId);
        if (conversation) {
            conversation.messages = [];
            conversation.metadata.lastUpdated = Date.now();
            conversation.metadata.contextSize = 0;
        }
    }

    /**
     * Deletes a conversation
     * @param conversationId The conversation ID to delete
     */
    deleteConversation(conversationId: string): void {
        this.conversations.delete(conversationId);
    }

    /**
     * Applies user preferences to agent configuration
     * @param preferences User preferences to apply
     */
    private applyUserPreferences(preferences: any): void {
        if (preferences.model) {
            this.config.modelName = preferences.model;
        }
        if (preferences.temperature !== undefined) {
            this.config.temperature = Math.max(0, Math.min(1, preferences.temperature));
        }
        // Add more preference mappings as needed
    }

    /**
     * Estimates token count for a string
     * @param text The text to estimate tokens for
     * @returns Estimated token count
     */
    private estimateTokens(text: string): number {
        // Simple estimation: ~4 characters per token
        return Math.ceil(text.length / 4);
    }

    /**
     * Updates agent configuration
     * @param newConfig Partial configuration to update
     */
    updateConfig(newConfig: Partial<AgentConfig>): void {
        this.config = { ...this.config, ...newConfig };
        
        // Reinitialize model with new configuration if needed
        if (newConfig.modelName || newConfig.temperature !== undefined) {
            const genAI = new GoogleGenerativeAI(validateApiKey(process.env.GEMINI_API_KEY));
            this.model = genAI.getGenerativeModel({ 
                model: this.config.modelName,
                generationConfig: {
                    temperature: this.config.temperature,
                    topP: this.config.topP,
                    maxOutputTokens: 2048,
                }
            });
        }
    }
}