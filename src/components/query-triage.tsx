
"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { handleQueryTriage, type QueryState } from "@/lib/actions";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AlertCircle, Bot, Loader2, Send } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? <Loader2 className="animate-spin" /> : <Send />}
      <span className="ml-2">Ask</span>
    </Button>
  );
}

export function QueryTriage() {
  const [state, setState] = useState<QueryState>({});

  const handleAction = async (formData: FormData) => {
    const result = await handleQueryTriage(state, formData);
    setState(result);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Intelligent Triage</CardTitle>
        <CardDescription>
          Ask a health-related question. The assistant will search the knowledge base or consult with an AI.
        </CardDescription>
      </CardHeader>
      <form action={handleAction}>
        <CardContent>
          <div className="flex w-full flex-col sm:flex-row sm:items-center gap-2">
            <Input
              name="query"
              placeholder="e.g., What are your clinic hours?"
              className="flex-grow"
              defaultValue={state?.query}
            />
            <SubmitButton />
          </div>
          {state?.error && (
             <p className="text-sm font-medium text-destructive mt-2">{state.error}</p>
          )}
        </CardContent>
      </form>
      {state?.data && (
        <CardFooter className="flex flex-col items-start gap-4 border-t pt-6">
            <div className="flex items-start gap-4">
                <Bot className="h-8 w-8 text-primary flex-shrink-0 mt-1" />
                <div>
                    <h3 className="font-semibold">Assistant's Response:</h3>
                    <p className="text-muted-foreground">{state.data.answer}</p>
                </div>
            </div>
            
            {state.data.escalate && (
                <Alert variant="destructive" className="w-full">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Escalation Required</AlertTitle>
                    <AlertDescription>
                        This query could not be fully answered and has been flagged for review by a healthcare professional.
                    </AlertDescription>
                </Alert>
            )}
        </CardFooter>
      )}
    </Card>
  );
}
