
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

interface DiseaseData {
    disease: string;
    symptoms: string[];
    isChronic: boolean;
}

// Parse the markdown table into a usable data structure.
const diseaseDatabase: DiseaseData[] = trainingData
    .trim()
    .split('\n')
    .slice(2) // Skip header and separator
    .map(line => {
        const parts = line.split('|').map(s => s.trim());
        return {
            disease: parts[1],
            symptoms: [parts[2].toLowerCase(), parts[3].toLowerCase(), parts[4].toLowerCase()],
            isChronic: parts[6].toLowerCase() === 'yes',
        };
    });

const diseaseChronicnessFlow = ai.defineFlow(
  {
    name: 'diseaseChronicnessFlow',
    inputSchema: PredictChronicDiseaseInputSchema,
    outputSchema: PredictChronicDiseaseOutputSchema,
  },
  async (input) => {
    const inputSymptoms = [
        input.symptom1.toLowerCase(),
        input.symptom2.toLowerCase(),
        input.symptom3.toLowerCase()
    ].sort();

    // Find a disease that has the same symptoms
    const match = diseaseDatabase.find(data => {
        const dbSymptoms = data.symptoms.sort();
        return JSON.stringify(dbSymptoms) === JSON.stringify(inputSymptoms);
    });

    if (match) {
        let isChronic = match.isChronic;
        let reasoning = `The symptoms match '${match.disease}', which is known to be a ${isChronic ? 'chronic' : 'non-chronic'} condition.`;
        
        // Add duration-based reasoning override if applicable
        if (!isChronic && input.duration >= 10) {
            isChronic = true;
            reasoning = `While the symptoms match '${match.disease}' (typically non-chronic), the long duration of ${input.duration} days suggests it may be developing into a chronic issue.`;
        } else if (isChronic && input.duration < 3) {
            reasoning = `The symptoms match '${match.disease}', which is a chronic condition. The current duration is short, but this condition is typically long-lasting.`
        }

        return {
            disease: match.disease,
            isChronic: isChronic,
            reasoning: reasoning,
        };
    }

    // Fallback if no exact symptom match is found
    const isChronicByDuration = input.duration >= 10;
    return {
        disease: 'Unknown',
        isChronic: isChronicByDuration,
        reasoning: `The symptoms did not match any known disease in our data. Based on the duration of ${input.duration} days, it has been classified as ${isChronicByDuration ? 'potentially chronic' : 'likely non-chronic'}.`,
    };
  }
);
