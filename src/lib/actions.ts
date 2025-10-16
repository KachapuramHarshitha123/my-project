
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { intelligentQueryTriage } from '@/ai/flows/intelligent-query-triage';
import { evaluateSymptoms } from '@/ai/flows/symptom-evaluator-flow';
import { predictChronicDisease } from '@/ai/flows/disease-chronicness-flow';
import { faqs, appointments, inventory, physicians, patients, predictionHistory } from '@/lib/data';
import { SymptomEvaluatorOutputSchema, SymptomEvaluatorInputSchema, PredictChronicDiseaseOutputSchema, PredictChronicDiseaseInputSchema } from '@/lib/schemas';

const QuerySchema = z.object({
  query: z.string().min(1, 'Query cannot be empty.'),
});

export type QueryState = {
  data?: {
    answer: string;
    escalate: boolean;
  };
  error?: string;
  query?: string;
};

export async function handleQueryTriage(
  prevState: QueryState,
  formData: FormData
): Promise<QueryState> {
  const validatedFields = QuerySchema.safeParse({
    query: formData.get('query'),
  });

  if (!validatedFields.success) {
    return { error: 'Please enter a valid query.' };
  }
  const { query } = validatedFields.data;

  try {
    const faqMatch = faqs.find(
      (faq) =>
        faq.question.toLowerCase().includes(query.toLowerCase()) ||
        query.toLowerCase().includes(faq.question.toLowerCase())
    );

    const result = await intelligentQueryTriage({
      query,
      faqAnswer: faqMatch?.answer,
    });

    return { data: result, query };
  } catch (e: any) {
    console.error('[handleQueryTriage Error]', e);
    return { query, error: e.message || 'Failed to process the query. Please try again.' };
  }
}

const AppointmentSchema = z.object({
  patientName: z.string().min(1, 'Patient name is required.'),
  physicianId: z.string().min(1, 'Physician is required.'),
  date: z.coerce.date({ required_error: 'Date is required.' }),
});

type AppointmentState = {
  message: string;
  status: 'success' | 'error';
};

export async function scheduleAppointment(
  prevState: AppointmentState | null,
  formData: FormData
): Promise<AppointmentState> {
  const rawData = {
    patientName: formData.get('patientName'),
    physicianId: formData.get('physicianId'),
    date: formData.get('date'),
  };
  
  const validatedFields = AppointmentSchema.safeParse(rawData);

  if (!validatedFields.success) {
    return {
      message: 'Invalid form data. Please check your inputs.',
      status: 'error',
    };
  }

  const { patientName, physicianId, date } = validatedFields.data;
  
  let patient = patients.find(p => p.name.toLowerCase() === patientName.toLowerCase());

  if (!patient) {
      const newPatient = {
          id: `patient-${Date.now()}`,
          name: patientName,
          dateOfBirth: 'N/A',
          contact: 'N/A',
          avatarId: `patient-${Math.ceil(Math.random() * 4)}`,
          activeConditions: [],
          visitHistory: [],
      };
      patients.unshift(newPatient);
      patient = newPatient;
  }
  const patientId = patient.id;

  const physician = physicians.find(p => p.id === physicianId);
  if (!physician) {
    return { message: 'Physician not found.', status: 'error' };
  }


  // For demonstration, we'll just check for same-day appointments for a physician
  const conflict = appointments.find(
    (appt) =>
      appt.physicianId === physicianId &&
      new Date(appt.dateTime).toDateString() === date.toDateString() &&
      appt.status === 'Scheduled'
  );

  if (conflict) {
    return {
      message: `Dr. ${
        physicians.find(p => p.id === conflict.physicianId)?.name || 'Physician'
      } already has a scheduled appointment on this day. Please choose another date or physician.`,
      status: 'error',
    };
  }

  // In a real app, you would save this to your database
  const newAppointment = {
    id: `appt-${Date.now()}`,
    patientId: patientId,
    patientName,
    physicianId,
    dateTime: date.toISOString(),
    status: 'Scheduled' as const,
  };
  appointments.push(newAppointment);

  // Simulate sending an email to the doctor
  console.log(`---
  New Appointment Scheduled!
  To: ${physician.email}
  Patient: ${patientName}
  Date: ${date.toLocaleDateString()}
  ---`);


  revalidatePath('/', 'layout');
  return {
    message: 'Appointment scheduled successfully!',
    status: 'success',
  };
}

const PatientRegistrationSchema = z.object({
    name: z.string().min(1, 'Name is required.'),
    dateOfBirth: z.string().min(1, 'Date of birth is required.'),
    contact: z.string().min(1, 'Contact is required.'),
});

export type PatientRegistrationState = {
    message: string;
    status: 'success' | 'error';
    errors?: {
        name?: string[];
        dateOfBirth?: string[];
        contact?: string[];
    }
};

export async function registerPatient(
    prevState: PatientRegistrationState | null,
    formData: FormData
): Promise<PatientRegistrationState> {
    const validatedFields = PatientRegistrationSchema.safeParse({
        name: formData.get('name'),
        dateOfBirth: formData.get('dateOfBirth'),
        contact: formData.get('contact'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Invalid form data. Please check your inputs.',
            status: 'error',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { name, dateOfBirth, contact } = validatedFields.data;

    const newPatient = {
        id: `patient-${Date.now()}`,
        name,
        dateOfBirth,
        contact,
        avatarId: `patient-${Math.ceil(Math.random() * 4)}`,
        activeConditions: [],
        visitHistory: [],
    };

    patients.unshift(newPatient);

    revalidatePath('/', 'layout');
    return {
        message: 'Patient registered successfully!',
        status: 'success',
    };
}


const InventoryItemSchema = z.object({
    itemName: z.string().min(1, 'Item name is required.'),
    currentStock: z.coerce.number().min(0, 'Stock must be a positive number.'),
    reorderThreshold: z.coerce.number().min(0, 'Threshold must be a positive number.'),
});

export type AddInventoryItemState = {
    message: string;
    status: 'success' | 'error';
    errors?: {
        itemName?: string[];
        currentStock?: string[];
        reorderThreshold?: string[];
    }
};

export async function addInventoryItem(
    prevState: AddInventoryItemState | null,
    formData: FormData
): Promise<AddInventoryItemState> {
    const validatedFields = InventoryItemSchema.safeParse({
        itemName: formData.get('itemName'),
        currentStock: formData.get('currentStock'),
        reorderThreshold: formData.get('reorderThreshold'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Invalid form data.',
            status: 'error',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { itemName, currentStock, reorderThreshold } = validatedFields.data;

    const newItem = {
        id: `inv-${Date.now()}`,
        itemName,
        currentStock,
        reorderThreshold,
        dailyConsumption: 0,
    };

    inventory.push(newItem);

    revalidatePath('/', 'layout');
    return {
        message: `${itemName} added to inventory.`,
        status: 'success',
    };
}


const UpdateInventoryItemSchema = z.object({
    itemId: z.string(),
    currentStock: z.coerce.number().min(0, 'Stock must be a non-negative number.'),
});

export type UpdateInventoryItemState = {
    message: string;
    status: 'success' | 'error';
    errors?: {
        currentStock?: string[];
    }
};

export async function updateInventoryItem(
    prevState: UpdateInventoryItemState | null,
    formData: FormData
): Promise<UpdateInventoryItemState> {
    const validatedFields = UpdateInventoryItemSchema.safeParse({
        itemId: formData.get('itemId'),
        currentStock: formData.get('currentStock'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Invalid form data.',
            status: 'error',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { itemId, currentStock } = validatedFields.data;

    const itemIndex = inventory.findIndex(item => item.id === itemId);

    if (itemIndex === -1) {
        return {
            message: 'Item not found.',
            status: 'error',
        };
    }

    inventory[itemIndex].currentStock = currentStock;

    revalidatePath('/', 'layout');
    return {
        message: 'Inventory stock updated successfully!',
        status: 'success',
    };
}


const SymptomEvaluationRequestSchema = SymptomEvaluatorInputSchema;

export type SymptomEvaluationState = {
  data?: z.infer<typeof SymptomEvaluatorOutputSchema>;
  error?: string;
  fieldErrors?: any;
};

export async function handleSymptomEvaluation(
  prevState: SymptomEvaluationState,
  formData: FormData
): Promise<SymptomEvaluationState> {
    const rawData = Object.fromEntries(formData.entries());
    const validatedFields = SymptomEvaluationRequestSchema.safeParse({
      ...rawData,
      age: parseInt(rawData.age as string, 10),
      weight: parseFloat(rawData.weight as string),
      height: parseFloat(rawData.height as string),
    });

  if (!validatedFields.success) {
    return {
      error: 'Invalid form data. Please check your inputs.',
      fieldErrors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    const result = await evaluateSymptoms(validatedFields.data);
    return { data: result };
  } catch (e: any) {
    console.error('[handleSymptomEvaluation Error]', e);
    return { error: e.message || 'An unknown error occurred during AI evaluation.' };
  }
}

export type PredictChronicDiseaseState = {
  data?: z.infer<typeof PredictChronicDiseaseOutputSchema>;
  error?: string;
  fieldErrors?: any;
};

export async function handleChronicDiseasePrediction(
  prevState: PredictChronicDiseaseState,
  formData: FormData
): Promise<PredictChronicDiseaseState> {
    const rawData = Object.fromEntries(formData.entries());
    const validatedFields = PredictChronicDiseaseInputSchema.safeParse(rawData);

  if (!validatedFields.success) {
    return {
      error: 'Invalid form data. Please check your inputs.',
      fieldErrors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    const result = await predictChronicDisease(validatedFields.data);
    
    // Save to history
    predictionHistory.push({
      id: `hist-${Date.now()}`,
      patientName: validatedFields.data.patientName,
      age: validatedFields.data.age,
      symptoms: [validatedFields.data.symptom1, validatedFields.data.symptom2, validatedFields.data.symptom3].join(', '),
      predictedDisease: result.disease,
      isChronic: result.isChronic,
      predictionDate: new Date().toISOString(),
    });

    revalidatePath('/chronic-disease-predictor');
    return { data: result };
  } catch (e: any) {
    console.error('[handleChronicDiseasePrediction Error]', e);
    return { error: e.message || 'An unknown error occurred during AI evaluation.' };
  }
}
