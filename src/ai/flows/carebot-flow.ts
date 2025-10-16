
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';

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

const diseaseDatabase: DiseaseInfo[] = knowledgeBaseData
    .trim()
    .split('\n')
    .slice(2)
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

const findDiseasesByUrgency = ai.defineTool(
    {
        name: 'findDiseasesByUrgency',
        description: 'Finds diseases based on their urgency level (Low, Medium, High, Critical).',
        inputSchema: z.object({ urgency: z.string() }),
        outputSchema: z.array(z.string()),
    },
    async ({ urgency }) => {
        return diseaseDatabase
            .filter(d => d.urgency.toLowerCase() === urgency.toLowerCase())
            .map(d => d.disease);
    }
);

const findChronicDiseases = ai.defineTool(
    {
        name: 'findChronicDiseases',
        description: 'Finds all diseases that are marked as chronic.',
        inputSchema: z.object({}),
        outputSchema: z.array(z.object({
            disease: z.string(),
            department: z.string(),
            doctor: z.string(),
            medication: z.string(),
        })),
    },
    async () => {
        return diseaseDatabase
            .filter(d => d.chronic.toLowerCase() === 'yes')
            .map(d => ({
                disease: d.disease,
                department: d.department,
                doctor: d.doctors,
                medication: d.medication,
            }));
    }
);

const findDoctorsBySymptoms = ai.defineTool(
    {
        name: 'findDoctorsBySymptoms',
        description: 'Finds available doctors and departments for a given set of symptoms.',
        inputSchema: z.object({ symptoms: z.array(z.string()) }),
        outputSchema: z.array(z.object({
            condition: z.string(),
            department: z.string(),
            doctor: z.string(),
            urgency: z.string(),
        })),
    },
    async ({ symptoms }) => {
        const lowerCaseSymptoms = symptoms.map(s => s.toLowerCase());
        return diseaseDatabase
            .filter(d => lowerCaseSymptoms.some(s => d.symptoms.toLowerCase().includes(s)))
            .map(d => ({
                condition: d.disease,
                department: d.department,
                doctor: d.doctors,
                urgency: d.urgency,
            }));
    }
);

const findDiseasesByDoctor = ai.defineTool(
    {
        name: 'findDiseasesByDoctor',
        description: 'Finds all diseases treated by a specific doctor.',
        inputSchema: z.object({ doctorName: z.string() }),
        outputSchema: z.array(z.object({
            disease: z.string(),
            inventory: z.string(),
        })),
    },
    async ({ doctorName }) => {
        return diseaseDatabase
            .filter(d => d.doctors.toLowerCase().includes(doctorName.toLowerCase()))
            .map(d => ({ disease: d.disease, inventory: d.inventory }));
    }
);

const checkInventory = ai.defineTool(
    {
        name: 'checkInventory',
        description: 'Checks the inventory requirements for a specific disease or medication.',
        inputSchema: z.object({ itemName: z.string() }),
        outputSchema: z.array(z.object({
            name: z.string(),
            value: z.number(),
        })),
    },
    async ({ itemName }) => {
        // This is a mock response. A real implementation would check a live inventory database.
        const mockInventoryLevels: { [key: string]: number } = {
            'antimalarial drugs': 70,
            'iv fluids': 50,
            'oxygen cylinders': 20,
            'paracetamol': 90,
        };

        const key = Object.keys(mockInventoryLevels).find(k => k.includes(itemName.toLowerCase()));

        return key ? [{ name: key, value: mockInventoryLevels[key] }, { name: 'IV Fluids', value: 50 }, { name: 'Oxygen Cylinders', value: 20 }] : [{ name: itemName, value: 80 }];
    }
);

const getSymptomFrequency = ai.defineTool(
    {
        name: 'getSymptomFrequency',
        description: 'Gets the frequency of symptoms across all diseases.',
        inputSchema: z.object({}),
        outputSchema: z.array(z.object({ name: z.string(), value: z.number() })),
    },
    async () => {
        const symptomCounts: { [key: string]: number } = {};
        diseaseDatabase.forEach(d => {
            d.symptoms.split(', ').forEach(symptom => {
                symptomCounts[symptom] = (symptomCounts[symptom] || 0) + 1;
            });
        });
        return Object.entries(symptomCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([name, value]) => ({ name, value }));
    }
);

const findDiseasesBySymptomWithUrgency = ai.defineTool(
    {
        name: 'findDiseasesBySymptomWithUrgency',
        description: 'Finds diseases matching a symptom and lists their urgency.',
        inputSchema: z.object({ symptom: z.string() }),
        outputSchema: z.array(z.object({ Disease: z.string(), Urgency: z.string(), Chronic: z.string(), Doctor: z.string() })),
    },
    async ({ symptom }) => {
        return diseaseDatabase
            .filter(d => d.symptoms.toLowerCase().includes(symptom.toLowerCase()))
            .map(d => ({
                Disease: d.disease,
                Urgency: d.urgency,
                Chronic: d.chronic,
                Doctor: d.doctors,
            }));
    }
);

const getAverageDiseaseDuration = ai.defineTool(
    {
        name: 'getAverageDiseaseDuration',
        description: 'Calculates the average duration of all diseases.',
        inputSchema: z.object({}),
        outputSchema: z.object({
            average: z.number(),
            distribution: z.array(z.object({ name: z.string(), value: z.number() })),
        }),
    },
    async () => {
        const durations = diseaseDatabase.map(d => parseInt(d.duration, 10));
        const average = durations.reduce((acc, d) => acc + d, 0) / durations.length;
        const distribution = [
            { name: '1-3 days', value: durations.filter(d => d >= 1 && d <= 3).length },
            { name: '4-6 days', value: durations.filter(d => d >= 4 && d <= 6).length },
            { name: '7-10 days', value: durations.filter(d => d >= 7 && d <= 10).length },
        ];
        return { average, distribution };
    }
);

const getDepartmentLoad = ai.defineTool(
    {
        name: 'getDepartmentLoad',
        description: 'Calculates the patient/disease load per department.',
        inputSchema: z.object({}),
        outputSchema: z.array(z.object({ name: z.string(), value: z.number() })),
    },
    async () => {
        const departmentCounts: { [key: string]: number } = {};
        diseaseDatabase.forEach(d => {
            departmentCounts[d.department] = (departmentCounts[d.department] || 0) + 1;
        });
        return Object.entries(departmentCounts).map(([name, value]) => ({ name, value }));
    }
);

const getTreatmentPlan = ai.defineTool(
    {
        name: 'getTreatmentPlan',
        description: 'Gets the full treatment plan for a specific disease.',
        inputSchema: z.object({ disease: z.string() }),
        outputSchema: z.object({
            Doctor: z.string(),
            Department: z.string(),
            Symptoms: z.string(),
            Medication: z.string(),
            Urgency: z.string(),
            'Inventory Needed': z.string(),
        }).optional(),
    },
    async ({ disease }) => {
        const d = diseaseDatabase.find(d => d.disease.toLowerCase() === disease.toLowerCase());
        if (!d) return undefined;
        return {
            Doctor: d.doctors,
            Department: d.department,
            Symptoms: d.symptoms,
            Medication: d.medication,
            Urgency: d.urgency,
            'Inventory Needed': d.inventory,
        };
    }
);


const careBotSystemPrompt = `You are an expert medical data analyst AI. Your name is CareBot.
You will answer user questions based on a knowledge base of diseases.
You have a number of tools at your disposal to query this data.
Based on the user's query, you MUST select the most appropriate tool and use its output to formulate a concise, one-line answer.
You MUST also determine the best way to visualize the data from the tool. Valid chart types are 'bar', 'pie', and 'table'.
If the query is ambiguous, ask a clarifying question.
If no tool can answer the question, state that you cannot answer and recommend a human expert.
Your final output MUST be a JSON object with 'answer', 'chartType', and 'chartData' (as a JSON string).`;

export const CareBotOutputSchema = z.object({
    answer: z.string().describe("A concise, one-line answer to the user's query."),
    chartType: z.enum(['bar', 'pie', 'table']).optional().describe("The suggested chart type for visualization."),
    chartData: z.string().optional().describe("The data for the chart, as a JSON string."),
});

export type CareBotOutput = z.infer<typeof CareBotOutputSchema>;

const careBotFlow = ai.defineFlow(
    {
        name: 'careBotFlow',
        inputSchema: z.object({ query: z.string() }),
        outputSchema: CareBotOutputSchema,
    },
    async (input) => {
        const llmResponse = await ai.generate({
            model: 'gemini-1.5-pro',
            prompt: input.query,
            system: careBotSystemPrompt,
            tools: [
                findDiseasesByUrgency,
                findChronicDiseases,
                findDoctorsBySymptoms,
                findDiseasesByDoctor,
                checkInventory,
                getSymptomFrequency,
                findDiseasesBySymptomWithUrgency,
                getAverageDiseaseDuration,
                getDepartmentLoad,
                getTreatmentPlan,
            ],
            output: {
                format: 'json',
                schema: CareBotOutputSchema,
            },
        });
        
        const output = llmResponse.output();
        if (!output) {
            return {
                answer: "I was unable to process that request. Please try again.",
            };
        }
        return output;
    }
);

export async function handleCareBotQuery(input: { query: string }): Promise<CareBotOutput> {
    return careBotFlow(input);
}
