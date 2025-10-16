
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
    .slice(2) // Skip header and separator
    .map(line => {
        const parts = line.split('|').map(s => s.trim()).slice(1, -1); // remove first and last empty strings
        return {
            disease: parts[0] || '',
            symptoms: parts[1] || '',
            duration: parts[2] || '',
            chronic: parts[3] || '',
            department: parts[4] || '',
            doctors: parts[5] || '',
            urgency: parts[6] || '',
            medication: parts[7] || '',
            inventory: parts[8] || '',
        };
    });

const findDiseaseInfo = ai.defineTool(
    {
        name: 'findDiseaseInfo',
        description: 'Looks up information about a specific disease or symptoms from the knowledge base.',
        inputSchema: z.object({
            diseaseOrSymptom: z.string().describe("The name of the disease or a symptom to look for."),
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
        const searchTerm = input.diseaseOrSymptom.toLowerCase();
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


const triagePrompt = ai.definePrompt({
    name: 'triagePrompt',
    input: { schema: IntelligentQueryTriageInputSchema },
    output: { schema: IntelligentQueryTriageOutputSchema },
    tools: [findDiseaseInfo],
    prompt: `You are an expert medical triage assistant. Your goal is to answer user questions based *only* on the information available in the provided knowledge base using the 'findDiseaseInfo' tool.

    - Analyze the user's query: '{{query}}'
    - Use the 'findDiseaseInfo' tool to search for relevant diseases or symptoms.
    - If you find relevant information, synthesize it into a helpful, clear, and concise answer. Present the information in a readable format (e.g., using bullet points).
    - Determine if the situation requires escalation. A query should be escalated if the urgency level is 'High' or 'Critical', or if you cannot find any information in the knowledge base.
    - If you cannot find any information, your answer MUST be: "I could not find any details for your query in the knowledge base. I recommend speaking to a professional for more information." and you MUST set escalate to true.
    - Do not make up information. Stick strictly to the tool's output.
    `,
});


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
        answer: "I'm sorry, I was unable to process your request. Please try again.",
        escalate: true,
      };
    }
    return output;
  }
);

    