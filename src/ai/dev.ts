import { config } from 'dotenv';
config();

import '@/ai/flows/intelligent-query-triage.ts';
import '@/ai/flows/symptom-evaluator-flow.ts';
import '@/ai/flows/disease-chronicness-flow.ts';
