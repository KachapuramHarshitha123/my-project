
"use client";

import { BarChart, PieChart } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "../ui/button";
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";

const SEVERITY_CONFIG = {
  mild: {
    color: "bg-green-500",
    label: "Mild",
    variant: "default",
    textColor: "text-green-700",
    bgColor: "bg-green-100",
    borderColor: "border-green-200",
  },
  moderate: {
    color: "bg-yellow-500",
    label: "Moderate",
    variant: "default",
    textColor: "text-yellow-700",
    bgColor: "bg-yellow-100",
    borderColor: "border-yellow-200",
  },
  severe: {
    color: "bg-red-500",
    label: "Severe",
    variant: "destructive",
    textColor: "text-red-700",
    bgColor: "bg-red-100",
    borderColor: "border-red-200",
  },
};

const CHART_COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

export function SymptomCheckerResults({ results }: { results: any }) {
  const { diagnosis, medicines, doctors, departmentCategories } = results;

  const severity = diagnosis.severity.toLowerCase() as keyof typeof SEVERITY_CONFIG;
  const severityConfig = SEVERITY_CONFIG[severity] || SEVERITY_CONFIG.mild;

  const departmentData = departmentCategories.map(
    (item: { department: string; count: number }) => ({
      name: item.department,
      value: item.count,
    })
  );

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-2xl">
            AI Analysis & Recommendations
          </CardTitle>
          <CardDescription>
            Based on the provided symptoms, here is a preliminary analysis.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert className={cn(severityConfig.bgColor, severityConfig.borderColor, severityConfig.textColor)}>
             <AlertTitle className="font-bold flex items-center gap-2">
              <span>Severity Level: {severityConfig.label}</span>
            </AlertTitle>
            <AlertDescription className={cn(severityConfig.textColor, 'font-medium')}>
              {diagnosis.assessment}
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recommended Medicines</CardTitle>
          <CardDescription>
            Availability is based on current inventory.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medicine</TableHead>
                <TableHead>Condition</TableHead>
                <TableHead className="text-center">Stock</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {medicines.map((med: any) => (
                <TableRow key={med.name}>
                  <TableCell className="font-medium">{med.name}</TableCell>
                  <TableCell>{med.condition}</TableCell>
                  <TableCell className="text-center">{med.stock}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={med.isAvailable ? 'default' : 'destructive'}>
                      {med.isAvailable ? "Available" : "Out of Stock"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Suggested Physician Departments</CardTitle>
            <CardDescription>
                A breakdown of physicians by department who can help.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <RechartsPieChart>
                <Pie
                  data={departmentData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {departmentData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                      background: "hsl(var(--background))",
                      borderColor: "hsl(var(--border))",
                  }}
                />
                <Legend />
              </RechartsPieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recommended Physicians</CardTitle>
            <CardDescription>
              List of available specialists.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {doctors.map((doc: any) => (
                <div
                  key={doc.name}
                  className="flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium">{doc.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {doc.specialization} - {doc.department}
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    View Slots
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {severity === "moderate" || severity === "severe" ? (
        <Alert variant="destructive">
            <BarChart className="h-4 w-4" />
          <AlertTitle>Smart Queue Rescheduling Recommendation</AlertTitle>
          <AlertDescription className="flex items-center justify-between">
            <p>
              This case is classified as {severity}. To prioritize this patient, should we proceed with finding and rescheduling a non-critical appointment?
            </p>
            <Button>Confirm Reschedule</Button>
          </AlertDescription>
        </Alert>
      ): null}
    </div>
  );
}
