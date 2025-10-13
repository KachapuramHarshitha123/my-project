

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { faqs } from "@/lib/data";
import { QueryTriage } from "@/components/query-triage";

export default function SymptomCheckerPage() {
  return (
    <div className="flex flex-col gap-6">
        <div>
            <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
            AI Symptom Checker
            </h1>
            <p className="text-muted-foreground">
            Check your symptoms using our AI-powered assistant.
            </p>
        </div>

        <QueryTriage />

    </div>
  );
}
