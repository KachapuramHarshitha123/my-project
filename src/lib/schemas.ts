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
