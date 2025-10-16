
'use server';

/**
 * @fileOverview A flow that predicts if a disease is chronic based on symptoms.
 *
 * - predictChronicDisease - A function that handles the prediction.
 * - PredictChronicDiseaseInput - The input type for the predictChronicDisease function.
 * - PredictChronicDiseaseOutput - The return type for the predictChronicDisease function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const PredictChronicDiseaseInputSchema = z.object({
  symptom1: z.string().describe('The first symptom.'),
  symptom2: z.string().describe('The second symptom.'),
  symptom3: z.string().describe('The third symptom.'),
  duration: z.coerce.number().describe('The duration of the symptoms in days.'),
});
export type PredictChronicDiseaseInput = z.infer<typeof PredictChronicDiseaseInputSchema>;

const PredictChronicDiseaseOutputSchema = z.object({
  disease: z.string().describe('The predicted disease name.'),
  isChronic: z.boolean().describe('Whether the disease is predicted to be chronic.'),
  reasoning: z.string().describe('A brief explanation for the prediction.'),
});
export type PredictChronicDiseaseOutput = z.infer<typeof PredictChronicDiseaseOutputSchema>;


export async function predictChronicDisease(input: PredictChronicDiseaseInput): Promise<PredictChronicDiseaseOutput> {
  return diseaseChronicnessFlow(input);
}

const trainingData = `
| Disease         | Symptom 1      | Symptom 2           | Symptom 3            | Duration (days) | Chronic |
| --------------- | -------------- | ------------------- | -------------------- | --------------- | ------- |
| Flu             | Fever          | Cough               | Headache             | 3               | No      |
| Malaria         | Fever          | Chills              | Sweating             | 5               | No      |
| COVID-19        | Cough          | Fever               | Shortness of breath  | 7               | No      |
| Migraine        | Headache       | Nausea              | Sensitivity to light | 2               | Yes     |
| Asthma          | Wheezing       | Shortness of breath | Chest tightness      | 10              | Yes     |
| Pneumonia       | Cough          | Chest pain          | Fever                | 6               | No      |
| Heart Attack    | Chest pain     | Shortness of breath | Sweating             | 1               | No      |
| GERD            | Chest pain     | Heartburn           | Regurgitation        | 4               | Yes     |
| Appendicitis    | Abdominal pain | Nausea              | Fever                | 2               | No      |
| IBS             | Abdominal pain | Diarrhea            | Bloating             | 7               | Yes     |
| Food Poisoning  | Nausea         | Vomiting            | Diarrhea             | 1               | No      |
| Dengue          | Fever          | Joint pain          | Rash                 | 6               | No      |
| Arthritis       | Joint pain     | Stiffness           | Swelling             | 10              | Yes     |
| Measles         | Rash           | Fever               | Runny nose           | 6               | No      |
| Chickenpox      | Rash           | Fever               | Itching              | 7               | No      |
| Anemia          | Fatigue        | Weakness            | Pale skin            | 10              | Yes     |
| Depression      | Fatigue        | Weight loss         | Loss of appetite     | 10              | Yes     |
| Hyperthyroidism | Weight loss    | Fast heartbeat      | Nervousness          | 10              | Yes     |
| Tuberculosis    | Night sweats   | Cough               | Weight loss          | 10              | Yes     |
| Strep throat    | Sore throat    | Fever               | Headache             | 3               | No      |
`;

const prompt = ai.definePrompt({
  name: 'diseaseChronicnessPrompt',
  input: { schema: PredictChronicDiseaseInputSchema },
  output: { schema: PredictChronicDiseaseOutputSchema },
  prompt: `You are a medical expert AI. Your task is to predict if a disease is chronic based on symptoms and duration.
  You have been trained on the following data:
  ${trainingData}

  A condition is generally considered chronic if it is long-lasting (typically more than 3 months, but can be shorter for recurring issues) or requires ongoing medical attention. Use the 'Duration (days)' and the nature of the symptoms to make your prediction. For example, a duration of 10 or more days often suggests a chronic condition.

  Now, analyze the following input and predict the disease and whether it is chronic. Provide a brief reasoning for your prediction.

  Symptoms:
  - {{symptom1}}
  - {{symptom2}}
  - {{symptom3}}
  Duration: {{duration}} days.
  `,
});

const diseaseChronicnessFlow = ai.defineFlow(
  {
    name: 'diseaseChronicnessFlow',
    inputSchema: PredictChronicDiseaseInputSchema,
    outputSchema: PredictChronicDiseaseOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
