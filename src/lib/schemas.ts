
import { z } from 'zod';

export const SymptomCheckSchema = z.object({
  name: z.string().min(1, "Patient name is required."),
  age: z.coerce.number().min(0, "Age must be a positive number."),
  gender: z.enum(["male", "female", "other"]),
  weight: z.coerce.number().optional(),
  height: z.coerce.number().optional(),
  symptoms: z.string().min(10, "Please provide a detailed description of the symptoms."),
  symptomDuration: z.string().min(1, "Symptom duration is required."),
  audio: z.string().optional(),
});

export type SymptomCheckFormValues = z.infer<typeof SymptomCheckSchema>;


const PatientInfoSchema = z.object({
  name: z.string().describe('The name of the patient.'),
  age: z.number().describe('The age of the patient.'),
  gender: z.string().describe('The gender of the patient.'),
  weight: z.number().optional().describe('The weight of the patient in kilograms.'),
  height: z.number().optional().describe('The height of the patient in centimeters.'),
});

const PhysicianSchema = z.object({
  name: z.string(),
  specialization: z.string(),
  department: z.string(),
});

const MedicineSchema = z.object({
  name: z.string(),
  stock: z.number(),
});

export const SymptomCheckerInputSchema = z.object({
  patientInfo: PatientInfoSchema,
  symptoms: z.string().describe('A description of the patient\'s symptoms.'),
  symptomDuration: z.string().describe('How long the patient has had the symptoms.'),
  audio: z.string().optional().describe('An optional audio recording of the symptoms description as a data URI.'),
  physicians: z.array(PhysicianSchema).describe('A list of available physicians.'),
  medicines: z.array(MedicineSchema).describe('A list of available medicines with their stock levels.'),
});
export type SymptomCheckerInput = z.infer<typeof SymptomCheckerInputSchema>;

export const SymptomCheckerOutputSchema = z.object({
  diagnosis: z.object({
    assessment: z.string().describe("A summary of the AI's preliminary diagnosis based on the symptoms."),
    severity: z.enum(['mild', 'moderate', 'severe']).describe('The classified severity of the condition.'),
  }),
  medicines: z.array(z.object({
    name: z.string().describe('The name of the recommended medicine.'),
    condition: z.string().describe('The condition this medicine is recommended for.'),
    isAvailable: z.boolean().describe('Whether the medicine is in stock.'),
    stock: z.number().describe('The current stock quantity of the medicine.'),
  })).describe('A list of recommended medicines, including their availability status.'),
  doctors: z.array(z.object({
    name: z.string().describe('The name of the recommended doctor.'),
    specialization: z.string().describe('The doctor\'s specialization.'),
    department: z.string().describe('The department the doctor belongs to.'),
  })).describe('A list of recommended doctors with their specializations and departments.'),
  departmentCategories: z.array(z.object({
    department: z.string().describe("The name of the department."),
    count: z.number().describe("The number of recommended doctors in this department.")
  })).describe('A list of recommended doctors per department, to be used for a pie chart visualization.'),
});
export type SymptomCheckerOutput = z.infer<typeof SymptomCheckerOutputSchema>;
