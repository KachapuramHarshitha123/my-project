
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { faqs } from "@/lib/data";
import { QueryTriage } from "@/components/query-triage";

export default function FaqPage() {
  return (
    <div className="flex flex-col gap-6">
        <div>
            <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
            FAQ & Triage
            </h1>
            <p className="text-muted-foreground">
            Get answers to common questions or use our AI assistant for triage.
            </p>
        </div>

        <QueryTriage />

         <Accordion type="single" collapsible className="w-full">
          {faqs.map((faq) => (
            <AccordionItem value={faq.id} key={faq.id}>
              <AccordionTrigger suppressHydrationWarning>{faq.question}</AccordionTrigger>
              <AccordionContent>{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

    </div>
  );
}
