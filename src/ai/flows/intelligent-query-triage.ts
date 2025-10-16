
'use server';

/**
 * @fileOverview A flow that triages user health queries, attempting to answer them from a FAQ knowledge base using an LLM.
 *
 * - intelligentQueryTriage - A function that handles the query triage process.
 * - IntelligentQueryTriageInput - The input type for the intelligentQueryTriage function.
 * - IntelligentQueryTriageOutput - The return type for the intelligentQueryTriage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IntelligentQueryTriageInputSchema = z.object({
  query: z.string().describe('The user health query.'),
  faqAnswer: z.string().optional().describe('Answer from FAQ knowledge base, if found.'),
});
export type IntelligentQueryTriageInput = z.infer<typeof IntelligentQueryTriageInputSchema>;

const IntelligentQueryTriageOutputSchema = z.object({
  answer: z.string().describe('The answer to the user query.'),
  escalate: z.boolean().describe('Whether the query should be escalated for review.'),
});
export type IntelligentQueryTriageOutput = z.infer<typeof IntelligentQueryTriageOutputSchema>;

export async function intelligentQueryTriage(input: IntelligentQueryTriageInput): Promise<IntelligentQueryTriageOutput> {
  return intelligentQueryTriageFlow(input);
}

const prompt = ai.definePrompt({
  name: 'intelligentQueryTriagePrompt',
  input: {schema: IntelligentQueryTriageInputSchema},
  output: {schema: IntelligentQueryTriageOutputSchema},
  prompt: `You are a helpful AI assistant that answers health-related questions.

  The user has asked the following question:
  "{{query}}"

  If an answer was found in the FAQ knowledge base, it is provided here:
  {{#if faqAnswer}}
  {{faqAnswer}}
  {{else}}
  No answer was found in the FAQ knowledge base.
  {{/if}}

  If an answer was found in the FAQ knowledge base, use that to answer the question.
  If no answer was found, try to answer the question, but if you can't find a good answer or if the query seems urgent or serious, set escalate to true.
  Otherwise, set escalate to false and provide a helpful response.`,
  model: 'gemini-1.5-flash-latest',
});

const intelligentQueryTriageFlow = ai.defineFlow(
  {
    name: 'intelligentQueryTriageFlow',
    inputSchema: IntelligentQueryTriageInputSchema,
    outputSchema: IntelligentQueryTriageOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    return output!;
  }
);
