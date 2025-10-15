
"use client";

import { useState, useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { scheduleAppointment } from "@/lib/actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { DatePicker } from "../ui/date-picker";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Patient, Physician } from "@/lib/types";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Schedule Appointment
    </Button>
  );
}

interface AppointmentFormProps {
    patients: Patient[];
    physicians: Physician[];
}

export function AppointmentForm({ patients, physicians }: AppointmentFormProps) {
  const [date, setDate] = useState<Date | undefined>();
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const [state, formAction, pending] = useActionState(scheduleAppointment, null);

  useEffect(() => {
    if (state) {
      toast({
        title: state.status === 'success' ? 'Success' : 'Error',
        description: state.message,
        variant: state.status === 'error' ? 'destructive' : 'default',
      });
      if (state.status === 'success') {
        setDate(undefined);
        formRef.current?.reset();
      }
    }
  }, [state, toast]);

  // We add this effect to clear the date when the form is not pending (i.e. after a submission)
  useEffect(() => {
    if (!pending) {
      setDate(undefined);
    }
  }, [pending]);


  return (
    <Card>
      <CardHeader>
        <CardTitle>New Appointment</CardTitle>
        <CardDescription>Fill out the form to schedule a new appointment.</CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="patientId">Patient</Label>
            <Select name="patientId" required>
              <SelectTrigger id="patientId">
                <SelectValue placeholder="Select a patient" />
              </SelectTrigger>
              <SelectContent>
                {patients.map(patient => (
                  <SelectItem key={patient.id} value={patient.id}>{patient.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="physicianId">Physician</Label>
            <Select name="physicianId" required>
              <SelectTrigger id="physicianId">
                <SelectValue placeholder="Select a physician" />
              </SelectTrigger>
              <SelectContent>
                {physicians.map(physician => (
                  <SelectItem key={physician.id} value={physician.id}>{physician.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <DatePicker 
                date={date} 
                setDate={setDate} 
                disabled={(d) => d < new Date(new Date().setHours(0,0,0,0))}
            />
            <input type="hidden" name="date" value={date?.toISOString() ?? ''} />
          </div>
          <SubmitButton />
        </form>
      </CardContent>
    </Card>
  );
}
