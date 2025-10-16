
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


const knowledgeBaseData = `
| Disease         | Symptoms                          | Duration (days) | Chronic | Department           | Available Doctor(s) | Urgency Level | Suggested Medication       | Inventory Items Needed      |
| --------------- | --------------------------------- | --------------- | ------- | -------------------- | ------------------- | ------------- | -------------------------- | --------------------------- |
| Flu             | Fever, Cough, Headache            | 3               | No      | General Medicine     | Dr. Asha, Dr. Mehul | Medium        | Paracetamol, Cough Syrup   | Paracetamol, Syrups         |
| Malaria         | Fever, Chills, Sweating           | 5               | No      | Infectious Diseases  | Dr. Rao             | High          | Antimalarials              | Antimalarial Drugs          |
| COVID-19        | Cough, Fever, Shortness of breath | 7               | No      | Pulmonology          | Dr. Farhan          | High          | Antivirals, Oxygen support | Oxygen Cylinders, PPE Kits  |
| Migraine        | Headache, Nausea, Sensitivity     | 2               | Yes     | Neurology            | Dr. Anjali          | Low           | Painkillers, Anti-nausea   | Painkillers                 |
| Asthma          | Wheezing, SOB, Chest tightness    | 10              | Yes     | Pulmonology          | Dr. Farhan          | High          | Inhalers, Steroids         | Inhalers, Steroid Medicines |
| Pneumonia       | Cough, Chest pain, Fever          | 6               | No      | Pulmonology          | Dr. Farhan          | High          | Antibiotics                | Antibiotics                 |
| Heart Attack    | Chest pain, SOB, Sweating         | 1               | No      | Cardiology           | Dr. Kavita          | Critical      | Emergency cardiac care     | Cardiac Monitors, Drugs     |
| GERD            | Chest pain, Heartburn, Reflux     | 4               | Yes     | Gastroenterology     | Dr. Singh           | Medium        | Antacids                   | Antacids                    |
| Appendicitis    | Abd. pain, Nausea, Fever          | 2               | No      | General Surgery      | Dr. Nidhi           | Critical      | Surgery                    | Surgical Kits               |
| IBS             | Abd. pain, Diarrhea, Bloating     | 7               | Yes     | Gastroenterology     | Dr. Singh           | Medium        | Antispasmodics             | Medicines                   |
| Food Poisoning  | Nausea, Vomiting, Diarrhea        | 1               | No      | General Medicine     | Dr. Mehul           | Medium        | Rehydration therapy        | IV Fluids                   |
| Dengue          | Fever, Joint pain, Rash           | 6               | No      | Infectious Diseases  | Dr. Rao             | High          | Supportive care            | Platelet Packs              |
| Arthritis       | Joint pain, Stiffness, Swelling   | 10              | Yes     | Rheumatology         | Dr. Neha            | Medium        | Anti-inflammatories        | Painkillers, Anti-inflams   |
| Measles         | Rash, Fever, Runny nose           | 6               | No      | Pediatrics / General | Dr. Asha            | Medium        | Supportive care            | Vaccines                    |
| Chickenpox      | Rash, Fever, Itching              | 7               | No      | Infectious Diseases  | Dr. Rao             | Medium        | Antihistamines             | Antihistamines              |
| Anemia          | Fatigue, Weakness, Pale skin      | 10              | Yes     | Hematology           | Dr. Neha            | Medium        | Iron supplements           | Iron Supplements            |
| Depression      | Fatigue, Weight loss, Appetite    | 10              | Yes     | Psychiatry           | Dr. Iqbal           | Medium        | Antidepressants            | Medications                 |
| Hyperthyroidism | Weight loss, Fast heartbeat       | 10              | Yes     | Endocrinology        | Dr. Anjali          | Medium        | Thyroid medications        | Medications                 |
| Tuberculosis    | Night sweats, Cough, Weight loss  | 10              | Yes     | Pulmonology          | Dr. Farhan          | High          | Antibiotics (long term)    | TB Drugs                    |
| Strep throat    | Sore throat, Fever, Headache      | 3               | No      | ENT                  | Dr. Rajeev          | Medium        | Antibiotics                | Antibiotics                 |
`;

interface DiseaseInfo {
    disease: string;
    symptoms: string;
    duration: string;
    chronic: string;
    department: string;
    doctors: string;
    urgency: string;
    medication: string;
    inventory: string;
}

const knowledgeDB: DiseaseInfo[] = knowledgeBaseData
    .trim()
    .split('\n')
    .slice(2) // Skip header and separator
    .map(line => {
        const parts = line.split('|').map(s => s.trim());
        return {
            disease: parts[1],
            symptoms: parts[2],
            duration: parts[3],
            chronic: parts[4],
            department: parts[5],
            doctors: parts[6],
            urgency: parts[7],
            medication: parts[8],
            inventory: parts[9],
        };
    });

const findDiseaseInfo = ai.defineTool(
    {
        name: 'findDiseaseInfo',
        description: 'Looks up information about a specific disease from the knowledge base.',
        inputSchema: z.object({
            diseaseOrSymptom: z.string().describe("The name of the disease or a symptom to look for."),
        }),
        outputSchema: z.object({
            found: z.boolean(),
            info: z.object({
                disease: z.string(),
                symptoms: z.string(),
                isChronic: z.string(),
                department: z.string(),
                urgency: z.string(),
                medication: z.string(),
                inventory: z.string(),
            }).optional(),
        }),
    },
    async (input) => {
        const searchTerm = input.diseaseOrSymptom.toLowerCase();
        const found = knowledgeDB.find(
            d => d.disease.toLowerCase().includes(searchTerm) || d.symptoms.toLowerCase().includes(searchTerm)
        );

        if (found) {
            return {
                found: true,
                info: {
                    disease: found.disease,
                    symptoms: found.symptoms,
                    isChronic: found.chronic,
                    department: found.department,
                    urgency: found.urgency,
                    medication: found.medication,
                    inventory: found.inventory,
                },
            };
        }
        return { found: false };
    }
);


const prompt = ai.definePrompt({
  name: 'intelligentQueryTriagePrompt',
  input: {schema: IntelligentQueryTriageInputSchema},
  output: {schema: IntelligentQueryTriageOutputSchema},
  tools: [findDiseaseInfo],
  prompt: `You are a helpful AI assistant that answers health-related questions based on a knowledge base.

  The user has asked the following question:
  "{{query}}"

  Use the findDiseaseInfo tool to look up information about diseases or symptoms from the user's query.
  If the tool finds relevant information, format it into a clear and helpful answer for the user. Include details like symptoms, urgency, and suggested treatment.
  
  If you can't find a good answer or if the query seems urgent or serious, set escalate to true.
  Otherwise, set escalate to false and provide a helpful response. If the tool returns no information, state that you could not find any details and recommend speaking to a professional.`,
  model: 'gemini-1.5-pro',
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
