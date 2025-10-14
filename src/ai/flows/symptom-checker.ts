
'use server';

/**
 * @fileOverview A comprehensive AI symptom checker that provides diagnosis, medicine, and doctor recommendations.
 *
 * - symptomChecker - The main function to process patient symptoms and provide analysis.
 * - SymptomCheckerInput - The Zod schema for the input.
 * - SymptomCheckerOutput - The Zod schema for the output.
 */

import { ai } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/google-genai';
import { z } from 'genkit/zod';
import wav from 'wav';

// Schemas for input and output

const PatientInfoSchema = z.object({
  name: z.string().describe('The name of the patient.'),
  age: z.number().describe('The age of the patient.'),
  gender: z.string().describe('The gender of the patient.'),
  weight: z.number().optional().describe('The weight of the patient in kilograms.'),
  height: z.number().optional().describe('The height of the patient in centimeters.'),
});

const PhysicianSchema = z.object({
  name: z.string(),
  specialization: z.string(),
  department: z.string(),
});

const MedicineSchema = z.object({
  name: z.string(),
  stock: z.number(),
});

export const SymptomCheckerInputSchema = z.object({
  patientInfo: PatientInfoSchema,
  symptoms: z.string().describe('A description of the patient\'s symptoms.'),
  symptomDuration: z.string().describe('How long the patient has had the symptoms.'),
  audio: z.string().optional().describe('An optional audio recording of the symptoms description as a data URI.'),
  physicians: z.array(PhysicianSchema).describe('A list of available physicians.'),
  medicines: z.array(MedicineSchema).describe('A list of available medicines with their stock levels.'),
});
export type SymptomCheckerInput = z.infer<typeof SymptomCheckerInputSchema>;

export const SymptomCheckerOutputSchema = z.object({
  diagnosis: z.object({
    assessment: z.string().describe("A summary of the AI's preliminary diagnosis based on the symptoms."),
    severity: z.enum(['mild', 'moderate', 'severe']).describe('The classified severity of the condition.'),
  }),
  medicines: z.array(z.object({
    name: z.string().describe('The name of the recommended medicine.'),
    condition: z.string().describe('The condition this medicine is recommended for.'),
    isAvailable: z.boolean().describe('Whether the medicine is in stock.'),
    stock: z.number().describe('The current stock quantity of the medicine.'),
  })).describe('A list of recommended medicines, including their availability status.'),
  doctors: z.array(z.object({
    name: z.string().describe('The name of the recommended doctor.'),
    specialization: z.string().describe('The doctor\'s specialization.'),
    department: z.string().describe('The department the doctor belongs to.'),
  })).describe('A list of recommended doctors with their specializations and departments.'),
  departmentCategories: z.record(z.number()).describe('A count of recommended doctors per department, to be used for a pie chart visualization. For example: { "Cardiology": 1, "General Medicine": 2 }'),
});
export type SymptomCheckerOutput = z.infer<typeof SymptomCheckerOutputSchema>;

// Main exported function
export async function symptomChecker(input: SymptomCheckerInput): Promise<SymptomCheckerOutput> {
  return symptomCheckerFlow(input);
}

// Genkit Prompt
const symptomCheckerPrompt = ai.definePrompt({
  name: 'symptomCheckerPrompt',
  input: { schema: SymptomCheckerInputSchema },
  output: { schema: SymptomCheckerOutputSchema },
  prompt: `
    You are an advanced AI medical assistant for a public health NGO. Your role is to conduct a preliminary triage based on patient information and symptoms.

    **Patient Information:**
    - Name: {{patientInfo.name}}
    - Age: {{patientInfo.age}}
    - Gender: {{patientInfo.gender}}
    {{#if patientInfo.weight}}- Weight: {{patientInfo.weight}} kg{{/if}}
    {{#if patientInfo.height}}- Height: {{patientInfo.height}} cm{{/if}}

    **Symptom Information:**
    - Description: {{symptoms}}
    - Duration: {{symptomDuration}}

    **Available Resources:**
    - Physicians: {{json physicians}}
    - Medicine Inventory: {{json medicines}}

    **Your Task:**

    1.  **Assess Symptoms & Classify Severity:**
        - Analyze the patient's symptoms and duration.
        - Provide a clear, concise preliminary "assessment".
        - Classify the severity as 'mild', 'moderate', or 'severe' based on the description. For example, a common cold is 'mild', persistent high fever is 'moderate', and chest pain or difficulty breathing is 'severe'.

    2.  **Recommend Medicines:**
        - Based on the assessment, recommend 1-3 relevant medicines from the provided inventory.
        - For each medicine, specify the 'condition' it treats.
        - Check the 'stock' from the inventory list. Set 'isAvailable' to true if stock > 0, otherwise false. Include the current 'stock' quantity.

    3.  **Recommend Doctors:**
        - Based on the assessment, recommend 1-3 relevant physicians from the available list.
        - Match the patient's condition to the doctor's 'specialization'.
        - Include the doctor's name, specialization, and department.

    4.  **Categorize Departments:**
        - Create a summary of the recommended doctors by their department.
        - The output should be an object where keys are department names and values are the count of doctors in that department. For example: { "Cardiology": 1, "General Medicine": 2 }.

    Generate a response in the specified JSON format.
  `,
});

// Genkit Flow
const symptomCheckerFlow = ai.defineFlow(
  {
    name: 'symptomCheckerFlow',
    inputSchema: SymptomCheckerInputSchema,
    outputSchema: SymptomCheckerOutputSchema,
  },
  async (input) => {
    // In a real-world scenario, you would process the audio input here if provided.
    // For this example, we will assume the text `symptoms` field is the primary source of truth.

    const { output } = await symptomCheckerPrompt(input);
    return output!;
  }
);
