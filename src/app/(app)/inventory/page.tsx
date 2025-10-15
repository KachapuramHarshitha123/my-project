
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { inventory } from "@/lib/data";
import { cn } from "@/lib/utils";


export default function InventoryPage() {
  const currentInventory = inventory;
  return (
    <div className="flex flex-col gap-6">
        <div>
            <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">
            Supply Inventory
            </h1>
            <p className="text-muted-foreground">
            Manage stock levels of critical supplies.
            </p>
        </div>
        <Card>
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
                            <TableHead className="text-right">Status</TableHead>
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
                                    <TableCell className="text-right">
                                        {isLowStock ? (
                                            <Badge variant="destructive">Low Stock</Badge>
                                        ) : (
                                            <Badge variant="secondary">In Stock</Badge>
                                        )}
                                    </TableCell>
                                </TableRow>
                            )
                        })}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    </div>
  );
}
