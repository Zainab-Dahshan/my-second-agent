import { GeminiAgent } from "./agents/gemini-agent";
import { config } from 'dotenv';

// Load environment variables
config();

async function main() {
    try {
        console.log("Initializing Enhanced Gemini Agent...");
        
        // Create agent with user preferences
        const agent = new GeminiAgent('user123', {
            temperature: 0.8,
            model: 'gemini-pro'
        });

        const conversationId = agent.createConversation('user123');
        console.log(`Created conversation: ${conversationId}`);

        // Example conversation with context
        const prompts = [
            "Hello! My name is Alex. I'm learning about AI development.",
            "What programming languages are best for AI?",
            "Can you recommend some resources for learning machine learning?",
            "What was my name again?" // This should show context awareness
        ];

        for (const prompt of prompts) {
            console.log(`\n👤: ${prompt}`);
            
            const response = await agent.generateResponse(prompt, conversationId);
            
            if (response.success) {
                console.log("🤖:", response.text);
                console.log(`⏱️  Response time: ${response.metadata?.processingTime}ms`);
            } else {
                console.error("❌ Error:", response.error);
            }

            // Small delay between messages
            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        // Show conversation history
        const conversation = agent.getConversation(conversationId);
        console.log("\n📋 Conversation History:");
        conversation?.messages.forEach(msg => {
            console.log(`${msg.role.toUpperCase()}: ${msg.content} (${new Date(msg.timestamp).toLocaleTimeString()})`);
        });

    } catch (error) {
        console.error("Failed to initialize agent:", error);
    }
}

main();