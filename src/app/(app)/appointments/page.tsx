
import { AppointmentForm } from "@/components/appointments/appointment-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { appointments, patients, physicians } from "@/lib/data";
import { format } from 'date-fns';

export default function AppointmentsPage() {
    const allPatients = patients;
    const allPhysicians = physicians;
    const allAppointments = appointments;

    const sortedAppointments = [...allAppointments].sort((a,b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
          Appointment Scheduling
        </h1>
        <p className="text-muted-foreground">
          Manage and schedule patient appointments.
        </p>
      </div>
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-1">
            <AppointmentForm patients={allPatients} physicians={allPhysicians}/>
        </div>
        <div className="lg:col-span-2">
            <Card>
                <CardHeader>
                    <CardTitle>Upcoming & Past Appointments</CardTitle>
                    <CardDescription>A list of all scheduled appointments.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Patient</TableHead>
                                <TableHead className="hidden sm:table-cell">Physician</TableHead>
                                <TableHead>Date & Time</TableHead>
                                <TableHead className="text-right">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedAppointments.map(appointment => {
                                const patient = allPatients.find(p => p.id === appointment.patientId);
                                const physician = allPhysicians.find(p => p.id === appointment.physicianId);
                                return (
                                <TableRow key={appointment.id}>
                                    <TableCell className="font-medium">{patient?.name || 'N/A'}</TableCell>
                                    <TableCell className="hidden sm:table-cell">{physician?.name || 'N/A'}</TableCell>
                                    <TableCell>{format(new Date(appointment.dateTime), "PPP, p")}</TableCell>
                                    <TableCell className="text-right">
                                        <Badge variant={appointment.status === 'Scheduled' ? 'default' : appointment.status === 'Completed' ? 'secondary' : 'destructive'}>
                                            {appointment.status}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
