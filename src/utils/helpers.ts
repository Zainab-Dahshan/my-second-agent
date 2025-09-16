export const validateApiKey = (apiKey: string | undefined): string => {
    if (!apiKey || apiKey.trim().length === 0) {
        throw new Error('API key is required and cannot be empty');
    }
    return apiKey;
};

export const sanitizeInput = (input: string): string => {
    return input.trim().slice(0, 1000); // Limit input length
};

export const generateId = (): string => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

export const formatTimestamp = (timestamp: number): string => {
    return new Date(timestamp).toISOString();
};

export const calculateTokens = (text: string): number => {
    // More accurate token estimation
    const words = text.split(/\s+/).length;
    const characters = text.length;
    return Math.ceil((words * 1.3) + (characters * 0.25));
};