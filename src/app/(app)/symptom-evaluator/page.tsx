
'use client';

import { useState, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { handleSymptomEvaluation, type SymptomEvaluationState } from '@/lib/actions';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, Bot } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full" suppressHydrationWarning>
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Evaluate Symptoms
    </Button>
  );
}

function SymptomCheckerResults({ state }: { state: SymptomEvaluationState }) {
  if (state.error) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Analysis Failed</AlertTitle>
        <AlertDescription>{state.error}</AlertDescription>
      </Alert>
    );
  }

  if (!state.data) {
    return null;
  }

  const { diagnosis, severity, recommendedDepartment } = state.data;
  const isSevere = severity === 'Moderate' || severity === 'Severe';

  return (
    <Card>
      <CardHeader className="flex flex-row items-start gap-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Bot className="h-5 w-5" />
        </div>
        <div>
            <CardTitle>AI Evaluation Results</CardTitle>
            <CardDescription>Based on the information provided.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
                <p className="font-semibold">Severity</p>
                <p className={isSevere ? 'text-destructive' : 'text-green-500'}>{severity}</p>
            </div>
            <div className="md:col-span-2">
                <p className="font-semibold">Recommended Department</p>
                <p>{recommendedDepartment}</p>
            </div>
            <div className="md:col-span-3">
                <p className="font-semibold">Potential Diagnosis</p>
                <p>{diagnosis}</p>
            </div>
        </div>
        
        {isSevere && (
            <>
                <Separator />
                <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Smart Queue Recommendation</AlertTitle>
                    <AlertDescription className="space-y-4">
                        <p>
                            Due to the '{severity}' severity of the symptoms, we recommend prioritizing this patient.
                            Would you like to review the schedule and potentially reschedule a non-critical appointment to accommodate this patient sooner?
                        </p>
                        <div className="flex gap-4">
                            <Button size="sm">Confirm & Reschedule</Button>
                            <Button size="sm" variant="outline">Dismiss</Button>
                        </div>
                    </AlertDescription>
                </Alert>
            </>
        )}
      </CardContent>
    </Card>
  );
}


export default function SymptomEvaluatorPage() {
  const [state, setState] = useState<SymptomEvaluationState>({});
  const formRef = useRef<HTMLFormElement>(null);

  const handleAction = async (formData: FormData) => {
    const result = await handleSymptomEvaluation({}, formData);
    setState(result);
    if (!result.error && !result.fieldErrors) {
        formRef.current?.reset();
    }
  }

  return (
    <div className="flex flex-col gap-6">
        <div>
            <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
                Symptom Evaluator
            </h1>
            <p className="text-muted-foreground">
                Use our AI assistant to evaluate patient symptoms and get triage recommendations.
            </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle>Patient Information</CardTitle>
                    <CardDescription>Enter the patient's details and symptoms below.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form ref={formRef} action={handleAction} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                             <div className="space-y-2">
                                <Label htmlFor="name">Patient Name</Label>
                                <Input id="name" name="name" placeholder="e.g. John Doe" required suppressHydrationWarning />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="age">Age</Label>
                                <Input id="age" name="age" type="number" placeholder="e.g. 35" required suppressHydrationWarning />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="weight">Weight (kg)</Label>
                                <Input id="weight" name="weight" type="number" placeholder="e.g. 70" required suppressHydrationWarning />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="height">Height (cm)</Label>
                                <Input id="height" name="height" type="number" placeholder="e.g. 175" required suppressHydrationWarning />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="symptoms">Symptoms</Label>
                            <Textarea id="symptoms" name="symptoms" placeholder="e.g. Fever, cough, and shortness of breath" required suppressHydrationWarning />
                        </div>

                         <div className="space-y-2">
                            <Label htmlFor="symptomDuration">Symptom Duration</Label>
                            <Input id="symptomDuration" name="symptomDuration" placeholder="e.g. 3 days" required suppressHydrationWarning />
                        </div>

                        <SubmitButton />
                    </form>
                </CardContent>
            </Card>

            <div className="space-y-6">
                <SymptomCheckerResults state={state} />
            </div>

        </div>
    </div>
  );
}
