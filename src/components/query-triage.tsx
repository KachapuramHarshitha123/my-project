
'use client';

import { useState, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { Bot, Loader2, Send, User } from 'lucide-react';

import { handleQueryTriage, type QueryState } from '@/lib/actions';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="icon" disabled={pending} suppressHydrationWarning>
      {pending ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <Send className="h-5 w-5" />
      )}
      <span className="sr-only">Submit Query</span>
    </Button>
  );
}

export function QueryTriage() {
  const [state, setState] = useState<QueryState>({});
  const formRef = useRef<HTMLFormElement>(null);

  const handleAction = async (formData: FormData) => {
    const result = await handleQueryTriage(state, formData);
    setState(result);
    if (!result.error) {
      formRef.current?.reset();
    }
  };

  return (
    <Card>
        <CardHeader>
            <CardTitle>AI-Powered Triage</CardTitle>
            <CardDescription>
                Ask a health-related question. Our AI will try to answer it or determine if it needs to be escalated to a professional.
            </CardDescription>
        </CardHeader>
      <CardContent>
        <div className="space-y-4">
            {state.query && (
                 <div className="flex items-start gap-4">
                    <AvatarIcon isUser={true} />
                    <div className="flex-1 rounded-lg bg-muted p-3">
                        <p className='font-bold'>Your Query</p>
                        <p>{state.query}</p>
                    </div>
                </div>
            )}
           {state.data && (
                <div className="flex items-start gap-4">
                     <AvatarIcon isUser={false} />
                    <div className="flex-1 space-y-2 rounded-lg border p-3">
                        <div className="flex justify-between items-center">
                            <p className='font-bold'>AI Response</p>
                            {state.data.escalate && <Badge variant="destructive">Escalation Recommended</Badge>}
                        </div>
                        <p>{state.data.answer}</p>
                    </div>
                </div>
            )}
             {state.error && (
                <div className="flex items-start gap-4">
                     <AvatarIcon isUser={false} />
                    <div className="flex-1 space-y-2 rounded-lg border border-destructive p-3">
                        <p className='font-bold text-destructive'>Error</p>
                        <p className="text-destructive">{state.error}</p>
                    </div>
                </div>
            )}
        </div>
        <form
          ref={formRef}
          action={handleAction}
          className="mt-4 flex items-center gap-2"
        >
          <Input name="query" placeholder="e.g., 'What are the symptoms of the flu?'" required suppressHydrationWarning />
          <SubmitButton />
        </form>
      </CardContent>
    </Card>
  );
}

function AvatarIcon({ isUser }: { isUser: boolean }) {
    if (isUser) {
        return (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                <User className="h-5 w-5" />
            </div>
        );
    }
    return (
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Bot className="h-5 w-5" />
        </div>
    );
}
