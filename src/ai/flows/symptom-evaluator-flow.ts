'use server';

/**
 * @fileOverview A symptom evaluation AI flow.
 *
 * - evaluateSymptoms - A function that handles the symptom evaluation process.
 * - SymptomEvaluatorInput - The input type for the evaluateSymptoms function.
 * - SymptomEvaluatorOutput - The return type for the evaluateSymptoms function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const SymptomEvaluatorInputSchema = z.object({
  name: z.string().describe("The patient's name."),
  age: z.number().describe("The patient's age."),
  weight: z.number().describe("The patient's weight in kg."),
  height: z.number().describe("The patient's height in cm."),
  symptoms: z.string().describe('A description of the symptoms.'),
  symptomDuration: z.string().describe('How long the patient has had the symptoms.'),
});
export type SymptomEvaluatorInput = z.infer<typeof SymptomEvaluatorInputSchema>;

export const SymptomEvaluatorOutputSchema = z.object({
  diagnosis: z.string().describe("The AI's suspected diagnosis based on the symptoms."),
  severity: z.enum(['Mild', 'Moderate', 'Severe']).describe('The assessed severity of the condition.'),
  recommendedDepartment: z.string().describe('The recommended medical department for the patient to visit.'),
});
export type SymptomEvaluatorOutput = z.infer<typeof SymptomEvaluatorOutputSchema>;

export async function evaluateSymptoms(input: SymptomEvaluatorInput): Promise<SymptomEvaluatorOutput> {
  return symptomEvaluatorFlow(input);
}

const prompt = ai.definePrompt({
  name: 'symptomEvaluatorPrompt',
  input: { schema: SymptomEvaluatorInputSchema },
  output: { schema: SymptomEvaluatorOutputSchema },
  prompt: `You are an expert medical triage AI. Analyze the patient's information and symptoms to provide a potential diagnosis, assess the severity, and recommend a medical department.

  Patient Information:
  - Name: {{name}}
  - Age: {{age}}
  - Weight: {{weight}} kg
  - Height: {{height}} cm
  - Symptoms: {{symptoms}}
  - Symptom Duration: {{symptomDuration}}

  Based on this information, provide a concise diagnosis, determine if the severity is Mild, Moderate, or Severe, and suggest the most appropriate medical department (e.g., General Practice, Cardiology, Pediatrics, Emergency).`,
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
