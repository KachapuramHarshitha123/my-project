

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import {
  Users,
  Calendar,
  Archive,
  LineChart,
  ClipboardList,
  HeartPulse,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";

const features = [
    {
        title: "Patient Registration",
        description: "Register new patients in the system.",
        href: "/patients",
        icon: Users,
    },
    {
        title: "Appointment Scheduling",
        description: "Manage patient appointments and scheduling.",
        href: "/appointments",
        icon: Calendar,
    },
    {
        title: "Inventory Tracker",
        description: "Track and manage medical supplies.",
        href: "/inventory",
        icon: Archive,
    },
    {
        title: "Analytics",
        description: "Visualize data and operational trends.",
        href: "/analytics",
        icon: LineChart,
    },
     {
        title: "FAQ & Triage",
        description: "Find answers and use AI for triage.",
        href: "/faq",
        icon: ClipboardList,
    },
    {
        title: "Symptom Evaluator",
        description: "Let an AI evaluate patient symptoms.",
        href: "/symptom-evaluator",
        icon: HeartPulse,
    },
    {
        title: "Chronic Disease Predictor",
        description: "Predict chronicness based on symptoms.",
        href: "/chronic-disease-predictor",
        icon: Activity,
    }
];

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
          ClinicOps Dashboard
        </h1>
        <p className="text-muted-foreground">
          Your intelligent public health command center.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <Link href={feature.href} key={feature.title}>
            <Card className={cn(
              "flex flex-col h-full hover:bg-muted/50 transition-all duration-300",
              "hover:shadow-lg hover:shadow-primary/20 hover:-translate-y-1"
              )}>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <feature.icon className="h-6 w-6 text-primary" />
                  <span className="text-lg">{feature.title}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
