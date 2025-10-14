
"use client";

import { SymptomCheckerForm } from "@/components/symptom-checker/symptom-checker-form";
import { useEffect, useState } from "react";

export default function SymptomCheckerPage() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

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

        {isClient && <SymptomCheckerForm />}

    </div>
  );
}
