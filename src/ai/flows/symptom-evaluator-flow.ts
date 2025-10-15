'use server';

/**
 * @fileOverview A symptom evaluation AI flow.
 *
 * - evaluateSymptoms - A function that handles the symptom evaluation process.
 */

import { ai } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/google-genai';
import {
  SymptomEvaluatorInput,
  SymptomEvaluatorInputSchema,
  SymptomEvaluatorOutput,
  SymptomEvaluatorOutputSchema,
} from '@/lib/schemas';

export async function evaluateSymptoms(input: SymptomEvaluatorInput): Promise<SymptomEvaluatorOutput> {
  return symptomEvaluatorFlow(input);
}

const prompt = ai.definePrompt({
  name: 'symptomEvaluatorPrompt',
  input: { schema: SymptomEvaluatorInputSchema },
  output: { schema: SymptomEvaluatorOutputSchema },
  model: googleAI('gemini-1.5-flash'),
  prompt: `You are an expert medical triage AI. Analyze the patient's information and symptoms to provide a potential diagnosis, assess the severity, and recommend a medical department.

  Patient Information:
  - Name: {{name}}
  - Age: {{age}}
  - Weight: {{weight}} kg
  - Height: {{height}} cm
  - Symptoms: {{symptoms}}
  - Symptom Duration: {{symptomDuration}}

  Based on this information, provide a concise potential diagnosis, determine if the severity is Mild, Moderate, or Severe, and suggest the most appropriate medical department (e.g., General Practice, Cardiology, Pediatrics, Emergency).`,
});

const symptomEvaluatorFlow = ai.defineFlow(
  {
    name: 'symptomEvaluatorFlow',
    inputSchema: SymptomEvaluatorInputSchema,
    outputSchema: SymptomEvaluatorOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
