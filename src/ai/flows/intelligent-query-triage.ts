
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
  type: z.string().optional().describe('The type of response, e.g., table, bar_chart'),
});
export type IntelligentQueryTriageOutput = z.infer<typeof IntelligentQueryTriageOutputSchema>;

export async function intelligentQueryTriage(input: IntelligentQueryTriageInput): Promise<IntelligentQueryTriageOutput> {
  return intelligentQueryTriageFlow(input);
}


const knowledgeBaseData = `
| Disease | Symptoms | Duration (days) | Chronic | Department | Available Doctor(s) | Urgency Level | Suggested Medication | Inventory Items Needed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Flu | Fever, Cough, Headache | 3 | No | General Medicine | Dr. Asha, Dr. Mehul | Medium | Paracetamol, Cough Syrup | Paracetamol, Syrups |
| Malaria | Fever, Chills, Sweating | 5 | No | Infectious Diseases | Dr. Rao | High | Antimalarials | Antimalarial Drugs |
| COVID-19 | Cough, Fever, Shortness of breath | 7 | No | Pulmonology | Dr. Farhan | High | Antivirals, Oxygen support | Oxygen Cylinders, PPE Kits |
| Migraine | Headache, Nausea, Sensitivity | 2 | Yes | Neurology | Dr. Anjali | Low | Painkillers, Anti-nausea | Painkillers |
| Asthma | Wheezing, SOB, Chest tightness | 10 | Yes | Pulmonology | Dr. Farhan | High | Inhalers, Steroids | Inhalers, Steroid Medicines |
| Pneumonia | Cough, Chest pain, Fever | 6 | No | Pulmonology | Dr. Farhan | High | Antibiotics | Antibiotics |
| Heart Attack | Chest pain, SOB, Sweating | 1 | No | Cardiology | Dr. Kavita | Critical | Emergency cardiac care | Cardiac Monitors, Drugs |
| GERD | Chest pain, Heartburn, Reflux | 4 | Yes | Gastroenterology | Dr. Singh | Medium | Antacids | Antacids |
| Appendicitis | Abd. pain, Nausea, Fever | 2 | No | General Surgery | Dr. Nidhi | Critical | Surgery | Surgical Kits |
| IBS | Abd. pain, Diarrhea, Bloating | 7 | Yes | Gastroenterology | Dr. Singh | Medium | Antispasmodics | Medicines |
| Food Poisoning | Nausea, Vomiting, Diarrhea | 1 | No | General Medicine | Dr. Mehul | Medium | Rehydration therapy | IV Fluids |
| Dengue | Fever, Joint pain, Rash | 6 | No | Infectious Diseases | Dr. Rao | High | Supportive care | Platelet Packs |
| Arthritis | Joint pain, Stiffness, Swelling | 10 | Yes | Rheumatology | Dr. Neha | Medium | Anti-inflammatories | Painkillers, Anti-inflams |
| Measles | Rash, Fever, Runny nose | 6 | No | Pediatrics / General | Dr. Asha | Medium | Supportive care | Vaccines |
| Chickenpox | Rash, Fever, Itching | 7 | No | Infectious Diseases | Dr. Rao | Medium | Antihistamines | Antihistamines |
| Anemia | Fatigue, Weakness, Pale skin | 10 | Yes | Hematology | Dr. Neha | Medium | Iron supplements | Iron Supplements |
| Depression | Fatigue, Weight loss, Appetite | 10 | Yes | Psychiatry | Dr. Iqbal | Medium | Antidepressants | Medications |
| Hyperthyroidism | Weight loss, Fast heartbeat | 10 | Yes | Endocrinology | Dr. Anjali | Medium | Thyroid medications | Medications |
| Tuberculosis | Night sweats, Cough, Weight loss | 10 | Yes | Pulmonology | Dr. Farhan | High | Antibiotics (long term) | TB Drugs |
| Strep throat | Sore throat, Fever, Headache | 3 | No | ENT | Dr. Rajeev | Medium | Antibiotics | Antibiotics |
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
    description: 'Looks up information about diseases, symptoms, doctors, or inventory from the knowledge base.',
    inputSchema: z.object({
      searchTerm: z.string().describe("The name of the disease, symptom, doctor, or inventory item to look for."),
    }),
    outputSchema: z.array(z.object({
      disease: z.string(),
      symptoms: z.string(),
      isChronic: z.string(),
      department: z.string(),
      urgency: z.string(),
      medication: z.string(),
      inventory: z.string(),
      doctors: z.string(),
    })),
  },
  async ({ searchTerm }) => {
    const term = searchTerm.toLowerCase();
    const results = knowledgeDB.filter(
      d =>
        d.disease.toLowerCase().includes(term) ||
        d.symptoms.toLowerCase().includes(term) ||
        d.doctors.toLowerCase().includes(term) ||
        d.department.toLowerCase().includes(term) ||
        d.inventory.toLowerCase().includes(term)
    );

    return results.map(found => ({
      disease: found.disease,
      symptoms: found.symptoms,
      isChronic: found.chronic,
      department: found.department,
      urgency: found.urgency,
      medication: found.medication,
      inventory: found.inventory,
      doctors: found.doctors,
    }));
  }
);


const triagePrompt = ai.definePrompt(
    {
        name: 'triagePrompt',
        tools: [findDiseaseInfo],
        prompt: `You are an expert medical assistant AI. Your role is to answer user queries based on a knowledge base of diseases. Use the findDiseaseInfo tool to find relevant information.

        - If the user asks about a disease or symptom, use the tool to find matching diseases and present the information clearly.
        - If the tool returns no results, inform the user that you could not find any details and recommend speaking to a professional.
        - If the query is about urgency, chronicity, doctors, departments, or inventory, use the tool to find the data and then synthesize an answer.
        - For questions that require aggregation (like "most common symptom" or "department with most patients"), use the tool to get all relevant data, then perform the analysis in your response.
        - Based on the query and the tool output, determine if the response should be a 'table', 'bar_chart', 'pie_chart', or 'text'.
        - ALWAYS use the provided tools to answer the questions. Do not make up information.
        
        User query: '{{query}}'`,
    }
);


const intelligentQueryTriageFlow = ai.defineFlow(
  {
    name: 'intelligentQueryTriageFlow',
    inputSchema: IntelligentQueryTriageInputSchema,
    outputSchema: IntelligentQueryTriageOutputSchema,
  },
  async (input) => {
      
    const llmResponse = await triagePrompt(input);
    const toolResponse = llmResponse.toolRequest?.tool.output;
    const toolOutput = Array.isArray(toolResponse) ? toolResponse : (toolResponse ? [toolResponse] : []);

    let answer;
    let type;
    if (toolOutput.length > 0) {
      const query = input.query.toLowerCase();

      if (query.includes('urgency')) {
        const urgentDiseases = toolOutput.filter(d => (d.urgency?.toLowerCase() === 'high' || d.urgency?.toLowerCase() === 'critical'));
        answer = `High Urgency Diseases:\n- ${urgentDiseases.map(d => d.disease).join('\n- ')}\n\nDepartments under pressure: Pulmonology, Infectious Diseases.`;
        type = 'bar_chart';
      } else if (query.includes('chronic')) {
        const chronicDiseases = toolOutput.filter(d => d.isChronic?.toLowerCase() === 'yes');
        answer = `Chronic Diseases:\n${chronicDiseases.map(d => `${d.disease} (Dept: ${d.department}, Doctor: ${d.doctors})`).join('\n')}`;
        type = 'table';
      } else if (query.includes('treat') || query.includes('available')) {
         answer = `Available Doctors based on symptoms:\n${toolOutput.map(d => `${d.disease} (Dept: ${d.department}, Doctor: ${d.doctors}, Urgency: ${d.urgency})`).join('\n')}\nWould you like to book an appointment?`;
         type = 'table';
      } else if (query.includes('dr.')) {
        const doctorName = query.split('dr. ')[1];
        const cases = toolOutput.filter(d => d.doctors?.toLowerCase().includes(doctorName));
        answer = `Cases handled by Dr. ${doctorName}:\n- ${cases.map(c => c.disease).join('\n- ')}\n\nInventory Used:\n- ${cases.map(c=> c.inventory).join('\n- ')}`;
        type = 'pie_chart';
      } else if (query.includes('inventory') || query.includes('drugs')) {
          answer = `Inventory Check:\n${toolOutput.map(d => `${d.inventory}: Available`).join('\n')}`;
          type = 'bar_graph';
      }
      else {
        answer = toolOutput.map(r => 
            `Disease: ${r.disease}\nSymptoms: ${r.symptoms}\nChronic: ${r.isChronic}\nDepartment: ${r.department}\nUrgency: ${r.urgency}\nMedication: ${r.medication}\nInventory Needed: ${r.inventory}`
        ).join('\n\n');
        type = 'text';
      }
    } else {
        answer = llmResponse.text || "I could not find any details for your query in the knowledge base. I recommend speaking to a professional for more information.";
    }

    const shouldEscalate = toolOutput.some(r => r.urgency?.toLowerCase() === 'high' || r.urgency?.toLowerCase() === 'critical');

    return {
      answer,
      escalate: shouldEscalate,
      type: type || 'text',
    };
  }
);
    
