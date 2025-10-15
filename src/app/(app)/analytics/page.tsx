import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { appointments as allAppointments, inventory as allInventory, patients as allPatients } from "@/lib/data";
import { AlertTriangle, Calendar, Users } from "lucide-react";
import { AttendanceChart } from "@/components/analytics/attendance-chart";

export default function AnalyticsPage() {
    const totalPatients = allPatients.length;
    const lowStockItems = allInventory.filter(i => i.currentStock < i.reorderThreshold).length;
    
    const today = new Date();
    today.setHours(0,0,0,0);

    const appointmentsToday = allAppointments.filter(a => {
        const apptDate = new Date(a.dateTime);
        return apptDate.toDateString() === today.toDateString() && a.status === 'Scheduled';
    }).length;

    // This is a simplified example. In a real app, you'd fetch this from a database.
    const appointmentsYesterday = allAppointments.filter(a => {
        const apptDate = new Date(a.dateTime);
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);
        return apptDate.toDateString() === yesterday.toDateString() && a.status === 'Scheduled';
    }).length;


  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
          Analytics Dashboard
        </h1>
        <p className="text-muted-foreground">
          Insights and trends for public health management.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Patients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPatients}</div>
            <p className="text-xs text-muted-foreground">Managed in the system</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Appointments Today</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{appointmentsToday}</div>
            <p className="text-xs text-muted-foreground">Scheduled for today</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lowStockItems}</div>
            <p className="text-xs text-muted-foreground">Items needing reorder</p>
          </CardContent>
        </Card>
      </div>
      <Card className="col-span-1 lg:col-span-3">
          <CardHeader>
            <CardTitle>Patient Attendance</CardTitle>
          </CardHeader>
          <CardContent>
              <AttendanceChart 
                  today={appointmentsToday}
                  yesterday={appointmentsYesterday}
              />
          </CardContent>
      </Card>
    </div>
  );
}
