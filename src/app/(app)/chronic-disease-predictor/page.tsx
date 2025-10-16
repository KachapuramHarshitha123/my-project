
'use client';

import { useState, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { handleChronicDiseasePrediction, type PredictChronicDiseaseState } from '@/lib/actions';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, Bot, Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full" suppressHydrationWarning>
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Predict Chronicness
    </Button>
  );
}

function PredictionResults({ state }: { state: PredictChronicDiseaseState }) {
  if (state.error) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Prediction Failed</AlertTitle>
        <AlertDescription>{state.error}</AlertDescription>
      </Alert>
    );
  }

  if (!state.data) {
    return null;
  }

  const { disease, isChronic, reasoning } = state.data;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start gap-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Bot className="h-5 w-5" />
        </div>
        <div>
            <CardTitle>AI Prediction Results</CardTitle>
            <CardDescription>Based on the information provided.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
            <p className="font-semibold">Predicted Disease</p>
            <p>{disease}</p>
        </div>
        <div className="space-y-2">
            <p className="font-semibold">Chronic Condition</p>
            <Badge variant={isChronic ? 'destructive' : 'secondary'}>
                {isChronic ? 'Yes, likely chronic' : 'No, likely not chronic'}
            </Badge>
        </div>
        <div className="space-y-2">
            <p className="font-semibold">Reasoning</p>
            <p className="text-muted-foreground">{reasoning}</p>
        </div>
      </CardContent>
    </Card>
  );
}


export default function ChronicDiseasePredictorPage() {
  const [state, setState] = useState<PredictChronicDiseaseState>({});
  const formRef = useRef<HTMLFormElement>(null);

  const handleAction = async (formData: FormData) => {
    const result = await handleChronicDiseasePrediction({}, formData);
    setState(result);
    if (!result.error && !result.fieldErrors) {
        // Optionally reset form on success
        // formRef.current?.reset();
    }
  }

  return (
    <div className="flex flex-col gap-6">
        <div>
            <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
                <Activity className="inline-block h-8 w-8 mr-2 text-primary" />
                Chronic Disease Predictor
            </h1>
            <p className="text-muted-foreground">
                Enter symptoms to predict if a condition is chronic.
            </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle>Symptom Information</CardTitle>
                    <CardDescription>Enter three main symptoms and their duration.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form ref={formRef} action={handleAction} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="symptom1">Symptom 1</Label>
                            <Input id="symptom1" name="symptom1" placeholder="e.g. Fever" required suppressHydrationWarning />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="symptom2">Symptom 2</Label>
                            <Input id="symptom2" name="symptom2" placeholder="e.g. Cough" required suppressHydrationWarning />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="symptom3">Symptom 3</Label>
                            <Input id="symptom3" name="symptom3" placeholder="e.g. Headache" required suppressHydrationWarning />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="duration">Duration (in days)</Label>
                            <Input id="duration" name="duration" type="number" placeholder="e.g. 5" required suppressHydrationWarning />
                        </div>
                        <SubmitButton />
                    </form>
                </CardContent>
            </Card>

            <div className="space-y-6">
                <PredictionResults state={state} />
            </div>
        </div>
    </div>
  );
}
