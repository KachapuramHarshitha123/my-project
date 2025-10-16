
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
});
export type PredictChronicDiseaseInput = z.infer<typeof PredictChronicDiseaseInputSchema>;

const PredictChronicDiseaseOutputSchema = z.object({
  disease: z.string().describe('The predicted disease name.'),
  isChronic: z.boolean().describe('Whether the disease is predicted to be chronic.'),
});
export type PredictChronicDiseaseOutput = z.infer<typeof PredictChronicDiseaseOutputSchema>;


export async function predictChronicDisease(input: PredictChronicDiseaseInput): Promise<PredictChronicDiseaseOutput> {
  // This is a wrapper, we will just call the tool directly for simplicity in the UI
  const result = await findDiseaseFromSymptoms(input);
  return result;
}

const trainingData = `
| Disease         | Symptom 1      | Symptom 2           | Symptom 3            | Chronic |
| --------------- | -------------- | ------------------- | -------------------- | ------- |
| Flu             | Fever          | Cough               | Headache             | No      |
| Malaria         | Fever          | Chills              | Sweating             | No      |
| COVID-19        | Cough          | Fever               | Shortness of breath  | No      |
| Migraine        | Headache       | Nausea              | Sensitivity to light | Yes     |
| Asthma          | Wheezing       | Shortness of breath | Chest tightness      | Yes     |
| Pneumonia       | Cough          | Chest pain          | Fever                | No      |
| Heart Attack    | Chest pain     | Shortness of breath | Sweating             | No      |
| GERD            | Chest pain     | Heartburn           | Regurgitation        | Yes     |
| Appendicitis    | Abdominal pain | Nausea              | Fever                | No      |
| IBS             | Abdominal pain | Diarrhea            | Bloating             | Yes     |
| Food Poisoning  | Nausea         | Vomiting            | Diarrhea             | No      |
| Dengue          | Fever          | Joint pain          | Rash                 | No      |
| Arthritis       | Joint pain     | Stiffness           | Swelling             | Yes     |
| Measles         | Rash           | Fever               | Runny nose           | No      |
| Chickenpox      | Rash           | Fever               | Itching              | No      |
| Anemia          | Fatigue        | Weakness            | Pale skin            | Yes     |
| Depression      | Fatigue        | Weight loss         | Loss of appetite     | Yes     |
| Hyperthyroidism | Weight loss    | Fast heartbeat      | Nervousness          | Yes     |
| Tuberculosis    | Night sweats   | Cough               | Weight loss          | Yes     |
| Strep throat    | Sore throat    | Fever               | Headache             | No      |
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
            isChronic: parts[5].toLowerCase() === 'yes',
        };
    });

export const findDiseaseFromSymptoms = ai.defineTool(
    {
        name: 'findDiseaseFromSymptoms',
        description: 'Finds a disease from a list of symptoms based on a predefined knowledge base.',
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
            return {
                disease: match.disease,
                isChronic: match.isChronic,
            };
        }

        return {
            disease: 'Unknown',
            isChronic: false,
        };
    }
);

// This flow is now just for the Chronic Disease Predictor page, which we are keeping separate for now.
const diseaseChronicnessFlow = ai.defineFlow(
  {
    name: 'diseaseChronicnessFlow',
    inputSchema: z.object({
        symptom1: z.string(),
        symptom2: z.string(),
        symptom3: z.string(),
        duration: z.coerce.number(),
    }),
    outputSchema: z.object({
        disease: z.string(),
        isChronic: z.boolean(),
        reasoning: z.string(),
    }),
  },
  async (input) => {
    const { disease, isChronic } = await findDiseaseFromSymptoms({
        symptom1: input.symptom1,
        symptom2: input.symptom2,
        symptom3: input.symptom3,
    });

    if (disease !== 'Unknown') {
        let finalIsChronic = isChronic;
        let reasoning = `The symptoms match '${disease}', which is known to be a ${isChronic ? 'chronic' : 'non-chronic'} condition.`;
        
        if (!isChronic && input.duration >= 10) {
            finalIsChronic = true;
            reasoning = `While the symptoms match '${disease}' (typically non-chronic), the long duration of ${input.duration} days suggests it may be developing into a chronic issue.`;
        } else if (isChronic && input.duration < 3) {
            reasoning = `The symptoms match '${disease}', which is a chronic condition. The current duration is short, but this condition is typically long-lasting.`
        }

        return {
            disease: disease,
            isChronic: finalIsChronic,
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
