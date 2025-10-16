
"use client";

import { useState, useEffect, useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FilePenLine, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { updateInventoryItem } from "@/lib/actions";
import type { InventoryItem } from "@/lib/types";


function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Update Stock
    </Button>
  );
}

interface UpdateInventoryItemFormProps {
    item: InventoryItem;
}

export function UpdateInventoryItemForm({ item }: UpdateInventoryItemFormProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  
  const [state, formAction] = useActionState(updateInventoryItem, null);

  useEffect(() => {
    if (!state) return;
    if (state.status === 'success') {
      toast({
        title: "Success",
        description: state.message,
      });
      setOpen(false);
    } else if (state.status === 'error') {
      toast({
        title: "Error",
        description: state.message,
        variant: "destructive",
      });
    }
  }, [state, toast]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <FilePenLine className="h-4 w-4" />
          <span className="sr-only">Update Item</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Update Stock: {item.itemName}</DialogTitle>
          <DialogDescription>
            Enter the new stock quantity for this item.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="grid gap-4 py-4">
          <input type="hidden" name="itemId" value={item.id} />
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="currentStock" className="text-right">
              New Stock
            </Label>
            <Input 
                id="currentStock" 
                name="currentStock" 
                type="number" 
                className="col-span-3"
                defaultValue={item.currentStock}
                required 
            />
          </div>
          {state?.errors?.currentStock && <p className="text-sm text-destructive col-start-2 col-span-3">{state.errors.currentStock}</p>}

          <DialogFooter>
            <DialogClose asChild>
                <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <SubmitButton />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
