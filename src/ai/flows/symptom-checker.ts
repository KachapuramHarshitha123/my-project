
'use server';

/**
 * @fileOverview A comprehensive AI symptom checker that provides diagnosis, medicine, and doctor recommendations.
 *
 * - symptomChecker - The main function to process patient symptoms and provide analysis.
 */

import { ai } from '@/ai/genkit';
import { SymptomCheckerInputSchema, type SymptomCheckerInput, SymptomCheckerOutputSchema, type SymptomCheckerOutput } from '@/lib/schemas';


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
        - The output should be an array of objects, where each object contains the department name and the count of recommended doctors in that department. For example: [ { "department": "Cardiology", "count": 1 }, { "department": "General Medicine", "count": 2 } ].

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
