import EditIcon from "@/components/store/icons/Edit";
import TrashIcon from "@/components/store/icons/Trash";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TabsContent } from "@/components/ui/tabs";
import { useState } from "react";

interface PersonalInformationProps {
  tabValue: string;
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface EditableFieldProps {
  label: string;
  value: string;
  inputId: string;
  inputName: string;
  inputType: "text" | "email";
  autoComplete: string;
  inputLabel: string;
  defaultValue?: string;
  placeholder?: string;
  description?: string;
  primaryButtonLabel?: string;
}

function EditableField({
  label,
  value,
  inputId,
  inputName,
  inputType,
  autoComplete,
  inputLabel,
  defaultValue,
  placeholder,
  description,
  primaryButtonLabel,
}: EditableFieldProps) {
  const editLabel = `Edit ${label.toLowerCase()}`;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(defaultValue ?? "");

  return (
    <div className="flex items-center py-3 px-3 md:px-4 gap-4 bg-muted rounded-lg">
      <div className="flex flex-auto flex-col gap-1 md:flex-row md:gap-6">
        <div className="font-bold">{label}</div>
        <div className="flex-auto md:text-right text-muted-foreground">{value}</div>
      </div>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          setDraft(defaultValue ?? "");
        }}
      >
        <DialogTrigger render={
          <Button type="button" size="icon-lg" variant="ghost" aria-label={editLabel} />
        }>
          <EditIcon className="size-7" />
        </DialogTrigger>
        <DialogContent
          primaryButtonLabel={primaryButtonLabel}
          cancelButtonClassName="text-muted-foreground"
          onSave={() => {
            setOpen(false);
            setDraft(defaultValue ?? "");
          }}
        >
          <DialogHeader>
            <DialogTitle>{editLabel}</DialogTitle>
          </DialogHeader>
          {description && <DialogDescription>{description}</DialogDescription>}
          <Label htmlFor={inputId} className="sr-only">{inputLabel}</Label>
          <Input
            id={inputId}
            name={inputName}
            type={inputType}
            autoComplete={autoComplete}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={placeholder}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function PersonalInformation({
  tabValue,
  user,
}: PersonalInformationProps) {
  const initialName = [user.firstName.trim(), user.lastName.trim()].filter(Boolean).join(" ");
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <TabsContent value={tabValue} className="flex flex-col gap-4">
        <EditableField
          label="Name"
          value={initialName}
          inputId="account-name"
          inputName="name"
          inputType="text"
          autoComplete="name"
          inputLabel="Name"
          defaultValue={initialName}
        />
        <EditableField
          label="Email"
          value={user.email}
          inputId="account-email"
          inputName="email"
          inputType="email"
          autoComplete="email"
          inputLabel="New email address"
          placeholder="New email address"
          description="Enter your new email address. We'll send a verification code to confirm the change."
          primaryButtonLabel="Send verification code"
        />
      </TabsContent>
      <TabsContent value={tabValue} className="mt-8">
        <div className="flex items-center border-b p-3 gap-4 border-destructive">
          <div className="flex flex-auto flex-col gap-1 md:flex-row md:gap-6">
            <div className="font-bold text-destructive">Delete Account</div>
          </div>
          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogTrigger render={
              <Button
                type="button"
                size="icon-lg"
                variant="ghost"
                className="hover:bg-muted-destructive"
                aria-label="Delete account" />
            }>
              <TrashIcon className="size-7 text-destructive" />
            </DialogTrigger>
            <DialogContent
              onSave={() => setDeleteOpen(false)}
              closeButtonClassName="hover:bg-muted-destructive"
              primaryButtonLabel="Delete account"
              primaryButtonVariant="destructive"
              cancelButtonClassName="hover:bg-muted-destructive text-muted-foreground"
            >
              <DialogHeader className="text-destructive">
                <DialogTitle>Delete account</DialogTitle>
              </DialogHeader>
              <DialogDescription>
                Are you sure you want to delete your account?<br />
                This action cannot be undone.<br /><br />
                All your personal information and account data will be permanently deleted.
              </DialogDescription>
            </DialogContent>
          </Dialog>
        </div>
      </TabsContent>
    </>
  );
}
