
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { intelligentQueryTriage } from '@/ai/flows/intelligent-query-triage';
import { symptomChecker } from '@/ai/flows/symptom-checker';
import { faqs, appointments, inventory, physicians } from '@/lib/data';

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
  } catch (e) {
    return { error: 'Failed to process the query. Please try again.' };
  }
}

const AppointmentSchema = z.object({
  patientId: z.string().min(1, 'Patient is required.'),
  physicianId: z.string().min(1, 'Physician is required.'),
  date: z.date({ required_error: 'Date is required.' }),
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
    patientId: formData.get('patientId'),
    physicianId: formData.get('physicianId'),
    date: new Date(formData.get('date') as string),
  };
  
  const validatedFields = AppointmentSchema.safeParse(rawData);

  if (!validatedFields.success) {
    return {
      message: 'Invalid form data. Please check your inputs.',
      status: 'error',
    };
  }

  const { patientId, physicianId, date } = validatedFields.data;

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
        conflict.physicianId.split('-')[1]
      } already has a scheduled appointment on this day. Please choose another date or physician.`,
      status: 'error',
    };
  }

  // In a real app, you would save this to your database
  const newAppointment = {
    id: `appt-${Date.now()}`,
    patientId,
    physicianId,
    dateTime: date.toISOString(),
    status: 'Scheduled' as const,
  };
  appointments.push(newAppointment);

  revalidatePath('/appointments');
  return {
    message: 'Appointment scheduled successfully!',
    status: 'success',
  };
}


const SymptomCheckSchema = z.object({
  name: z.string().min(1, "Patient name is required."),
  age: z.coerce.number().min(0, "Age must be a positive number."),
  gender: z.enum(["male", "female", "other"]),
  weight: z.coerce.number().optional(),
  height: z.coerce.number().optional(),
  symptoms: z.string().min(10, "Please provide a detailed description of the symptoms."),
  symptomDuration: z.string().min(1, "Symptom duration is required."),
  audio: z.string().optional(),
});

type SymptomCheckState = {
  data?: any;
  error?: string;
};

export async function handleSymptomCheck(
  values: z.infer<typeof SymptomCheckSchema>
): Promise<SymptomCheckState> {
  try {
    const result = await symptomChecker({
      patientInfo: {
        name: values.name,
        age: values.age,
        gender: values.gender,
        weight: values.weight,
        height: values.height,
      },
      symptoms: values.symptoms,
      symptomDuration: values.symptomDuration,
      physicians: physicians.map(p => ({name: p.name, specialization: p.specialty, department: p.specialty === 'Cardiology' ? 'Cardiology' : 'General Medicine'})),
      medicines: inventory.map(i => ({name: i.itemName, stock: i.currentStock})),
    });

    return { data: result };
  } catch (e: any) {
    console.error(e);
    return { error: e.message || 'Failed to process the symptom check. Please try again.' };
  }
}
