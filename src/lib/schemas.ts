
import { z } from 'zod';

export const SymptomEvaluatorInputSchema = z.object({
  name: z.string().describe("The patient's name."),
  age: z.number().describe("The patient's age."),
  weight: z.number().describe("The patient's weight in kg."),
  height: z.number().describe("The patient's height in cm."),
  symptoms: z.string().describe('A description of the symptoms.'),
  symptomDuration: z.string().describe('How long the patient has had the symptoms.'),
});
export type SymptomEvaluatorInput = z.infer<typeof SymptomEvaluatorInputSchema>;

export const SymptomEvaluatorOutputSchema = z.object({
  diagnosis: z.string().describe("The AI's suspected diagnosis based on the symptoms."),
  severity: z.enum(['Mild', 'Moderate', 'Severe']).describe('The assessed severity of the condition.'),
  recommendedDepartment: z.string().describe('The recommended medical department for the patient to visit.'),
});
export type SymptomEvaluatorOutput = z.infer<typeof SymptomEvaluatorOutputSchema>;

export const PredictChronicDiseaseInputSchema = z.object({
  patientName: z.string().min(1, "Patient name is required.").describe("The patient's name."),
  age: z.coerce.number().min(1, "Age is required and must be a positive number.").describe("The patient's age."),
  symptom1: z.string().min(1, "Symptom 1 is required.").describe('The first symptom.'),
  symptom2: z.string().min(1, "Symptom 2 is required.").describe('The second symptom.'),
  symptom3: z.string().min(1, "Symptom 3 is required.").describe('The third symptom.'),
  duration: z.coerce.number().min(1, "Duration is required and must be a positive number.").describe('The duration of the symptoms in days.'),
});
export type PredictChronicDiseaseInput = z.infer<typeof PredictChronicDiseaseInputSchema>;

export const PredictChronicDiseaseOutputSchema = z.object({
  disease: z.string().describe('The predicted disease name.'),
  isChronic: z.boolean().describe('Whether the disease is predicted to be chronic.'),
  reasoning: z.string().describe('A brief explanation for the prediction.'),
  department: z.string().optional().describe('The recommended department.'),
  availableDoctors: z.string().optional().describe('The available doctors for the department.'),
});
export type PredictChronicDiseaseOutput = z.infer<typeof PredictChronicDiseaseOutputSchema>;
