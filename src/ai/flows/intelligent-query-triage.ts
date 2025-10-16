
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
| Tuberculosis    | Night sweats, Cough, Wt. loss     | 10              | Yes     | Pulmonology          | Dr. Farhan          | High          | Antibiotics (long term)    | TB Drugs                    |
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
    .slice(2)
    .map(line => {
        const parts = line.split('|').map(s => s.trim());
        if (parts.length < 10) return null;
        return {
            disease: parts[1] || '',
            symptoms: parts[2] || '',
            duration: parts[3] || '',
            chronic: parts[4] || '',
            department: parts[5] || '',
            doctors: parts[6] || '',
            urgency: parts[7] || '',
            medication: parts[8] || '',
            inventory: parts[9] || '',
        };
    }).filter((item): item is DiseaseInfo => item !== null && item.disease !== '');

const findDiseaseInfo = ai.defineTool(
    {
        name: 'findDiseaseInfo',
        description: 'Looks up information about a specific disease or symptoms from the knowledge base.',
        inputSchema: z.object({
            searchTerm: z.string().describe("The name of the disease or a symptom to look for."),
        }),
        outputSchema: z.array(z.object({
            disease: z.string(),
            symptoms: z.string(),
            isChronic: z.string(),
            department: z.string(),
            urgency: z.string(),
            medication: z.string(),
            inventory: z.string(),
        })),
    },
    async (input) => {
        const searchTerm = input.searchTerm.toLowerCase();
        const results = knowledgeDB.filter(
            d => d.disease.toLowerCase().includes(searchTerm) || d.symptoms.toLowerCase().includes(searchTerm)
        );

        return results.map(found => ({
            disease: found.disease,
            symptoms: found.symptoms,
            isChronic: found.chronic,
            department: found.department,
            urgency: found.urgency,
            medication: found.medication,
            inventory: found.inventory,
        }));
    }
);


const triagePrompt = ai.definePrompt(
    {
        name: 'triagePrompt',
        input: { schema: IntelligentQueryTriageInputSchema },
        output: { schema: IntelligentQueryTriageOutputSchema },
        tools: [findDiseaseInfo],
        system: `You are an expert medical assistant AI for a public health clinic. 
        Your goal is to answer user queries based on a knowledge base of diseases.
        Use the 'findDiseaseInfo' tool to get information.
        
        - If the user asks a general question about a disease or symptom, use the tool and format the answer clearly.
        - Analyze the results from the tool to provide insights. For example, if multiple diseases are returned, present them in a table. If a query is about urgency, list the diseases that match.
        - Based on the 'Urgency Level' from the tool's output, determine if escalation is needed. 'High' or 'Critical' urgency always requires escalation.
        - If the tool returns no results, state that you could not find information and recommend speaking to a professional. In this case, escalation is always required.
        - For visualizations, suggest them in your text response (e.g., "Here is a breakdown... (as a Pie Chart)").
        - Be conversational and helpful.`,
    },
);


const intelligentQueryTriageFlow = ai.defineFlow(
  {
    name: 'intelligentQueryTriageFlow',
    inputSchema: IntelligentQueryTriageInputSchema,
    outputSchema: IntelligentQueryTriageOutputSchema,
  },
  async (input) => {
    const { output } = await triagePrompt(input);
    
    if (!output) {
      return {
        answer: "I was unable to process your request at this time. Please try again later.",
        escalate: true,
      };
    }

    return output;
  }
);

    