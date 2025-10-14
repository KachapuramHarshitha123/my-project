
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Mic, Bot, AlertCircle } from "lucide-react";
import { SymptomCheckerResults } from "./symptom-checker-results";
import { handleSymptomCheck } from "@/lib/actions";

const formSchema = z.object({
  name: z.string().min(1, "Patient name is required."),
  age: z.coerce.number().min(0, "Age must be a positive number."),
  gender: z.enum(["male", "female", "other"]),
  weight: z.coerce.number().optional(),
  height: z.coerce.number().optional(),
  symptoms: z.string().min(10, "Please provide a detailed description of the symptoms."),
  symptomDuration: z.string().min(1, "Symptom duration is required."),
  audio: z.string().optional(),
});

type SymptomFormValues = z.infer<typeof formSchema>;

export function SymptomCheckerForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<SymptomFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      age: undefined,
      gender: undefined,
      weight: undefined,
      height: undefined,
      symptoms: "",
      symptomDuration: "",
      audio: "",
    },
  });

  const onSubmit = async (values: SymptomFormValues) => {
    setIsLoading(true);
    setError(null);
    setResults(null);
    try {
      const result = await handleSymptomCheck(values);
      if (result.error) {
        setError(result.error);
      } else {
        setResults(result.data);
      }
    } catch (e) {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-2xl">Patient & Symptom Information</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                    <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Patient Name</FormLabel>
                        <FormControl>
                            <Input placeholder="John Doe" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                        <FormField
                        control={form.control}
                        name="age"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Age</FormLabel>
                            <FormControl>
                                <Input type="number" placeholder="42" {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                        <FormField
                        control={form.control}
                        name="gender"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Gender</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select gender" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                <SelectItem value="male">Male</SelectItem>
                                <SelectItem value="female">Female</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <FormField
                        control={form.control}
                        name="weight"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Weight (kg, optional)</FormLabel>
                            <FormControl>
                                <Input type="number" placeholder="70" {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                        <FormField
                        control={form.control}
                        name="height"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Height (cm, optional)</FormLabel>
                            <FormControl>
                                <Input type="number" placeholder="175" {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                    </div>
                </div>
                <div className="space-y-4">
                    <FormField
                        control={form.control}
                        name="symptoms"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Symptom Description</FormLabel>
                            <FormControl>
                                <div className="relative">
                                <Textarea
                                    placeholder="e.g., 'I have a sore throat and a fever of 101°F...'"
                                    className="resize-none pr-10"
                                    rows={5}
                                    {...field}
                                />
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    className="absolute bottom-2 right-2"
                                >
                                    <Mic className="h-4 w-4" />
                                    <span className="sr-only">Use voice input</span>
                                </Button>
                                </div>
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                     <FormField
                        control={form.control}
                        name="symptomDuration"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Symptom Duration</FormLabel>
                            <FormControl>
                                <Input placeholder="e.g., '3 days'" {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                </div>
              </div>
              <Button type="submit" disabled={isLoading}>
                {isLoading && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Analyze Symptoms
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      
      {isLoading && (
        <div className="flex items-center justify-center gap-4 p-8 rounded-lg border bg-card text-card-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-lg">AI is analyzing symptoms, please wait...</p>
        </div>
      )}

      {error && (
         <div className="flex items-start gap-4 p-4 rounded-lg border bg-destructive/10 text-destructive">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <div>
                <h4 className="font-semibold">Analysis Failed</h4>
                <p>{error}</p>
            </div>
        </div>
      )}

      {results && <SymptomCheckerResults results={results} />}
    </>
  );
}
