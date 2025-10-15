

'use client';
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { inventory as currentInventory } from "@/lib/data";
import { cn } from "@/lib/utils";
import { AddInventoryItemForm } from "@/components/inventory/add-inventory-item-form";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { UpdateInventoryItemForm } from "@/components/inventory/update-inventory-item-form";

const CHART_COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

export const dynamic = 'force-dynamic';

export default function InventoryPage() {
  const chartData = currentInventory.map(item => ({
      name: item.itemName,
      value: item.currentStock
  }));

  return (
    <div className="flex flex-col gap-6">
        <div className="flex justify-between items-start">
            <div>
                <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
                Supply Inventory
                </h1>
                <p className="text-muted-foreground">
                Manage stock levels of critical supplies.
                </p>
            </div>
            <AddInventoryItemForm />
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
                <CardHeader>
                    <CardTitle>Inventory Status</CardTitle>
                    <CardDescription>Current stock of vaccines and supplies.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Item Name</TableHead>
                                <TableHead className="text-center">Current Stock</TableHead>
                                <TableHead className="text-center hidden sm:table-cell">Reorder Threshold</TableHead>
                                <TableHead className="text-center">Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {currentInventory.map(item => {
                                const isLowStock = item.currentStock < item.reorderThreshold;
                                return (
                                    <TableRow key={item.id} className={cn(isLowStock && "bg-destructive/10")}>
                                        <TableCell className="font-medium">{item.itemName}</TableCell>
                                        <TableCell className="text-center">{item.currentStock}</TableCell>
                                        <TableCell className="text-center hidden sm:table-cell">{item.reorderThreshold}</TableCell>
                                        <TableCell className="text-center">
                                            {isLowStock ? (
                                                <Badge variant="destructive">Low Stock</Badge>
                                            ) : (
                                                <Badge variant="secondary">In Stock</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <UpdateInventoryItemForm item={item} />
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

             <Card className="lg:col-span-2">
                <CardHeader>
                    <CardTitle>Stock Distribution</CardTitle>
                    <CardDescription>A visual breakdown of inventory items.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            nameKey="name"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            >
                            {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                            ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    background: "hsl(var(--background))",
                                    borderColor: "hsl(var(--border))",
                                }}
                            />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}
