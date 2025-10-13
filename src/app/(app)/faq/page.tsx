import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { faqs } from "@/lib/data";

type FaqGroup = {
    [category: string]: typeof faqs;
}

export default function FaqPage() {
    const groupedFaqs = faqs.reduce((acc, faq) => {
        if (!acc[faq.category]) {
            acc[faq.category] = [];
        }
        acc[faq.category].push(faq);
        return acc;
    }, {} as FaqGroup);


  return (
    <div className="flex flex-col gap-6">
        <div>
            <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
            Frequently Asked Questions
            </h1>
            <p className="text-muted-foreground">
            Find answers to common public health questions.
            </p>
        </div>

        <Card>
            <CardContent className="p-6">
                <div className="space-y-6">
                {Object.entries(groupedFaqs).map(([category, faqs]) => (
                    <div key={category}>
                        <h2 className="mb-4 text-xl font-semibold tracking-tight">{category}</h2>
                        <Accordion type="single" collapsible className="w-full">
                            {faqs.map(faq => (
                                <AccordionItem value={faq.id} key={faq.id}>
                                    <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                                    <AccordionContent>
                                    {faq.answer}
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </div>
                ))}
                </div>
            </CardContent>
        </Card>
    </div>
  );
}
