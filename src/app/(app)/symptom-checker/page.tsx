
import { SymptomCheckerForm } from "@/components/symptom-checker/symptom-checker-form";

export default function SymptomCheckerPage() {
  return (
    <div className="flex flex-col gap-6">
        <div>
            <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
            AI Symptom Checker
            </h1>
            <p className="text-muted-foreground">
            Enter patient details and symptoms to get an AI-powered analysis.
            </p>
        </div>

        <SymptomCheckerForm />

    </div>
  );
}
