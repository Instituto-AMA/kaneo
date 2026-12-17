import { Check, UserIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { propertyChipClass } from "@/components/custom-fields/property-chip-class";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { getInitials } from "@/lib/get-initials";

export type AssigneeOption = {
  id: string;
  name: string;
  image: string | null;
};

type CreateTaskAssigneePickerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  options: AssigneeOption[];
  selectedUser: AssigneeOption | undefined;
  onChange: (userId: string) => void;
};

export function CreateTaskAssigneePicker({
  open,
  onOpenChange,
  options,
  selectedUser,
  onChange,
}: CreateTaskAssigneePickerProps) {
  const { t } = useTranslation();

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            propertyChipClass,
            selectedUser && "bg-accent/30 text-foreground",
          )}
        >
          {selectedUser ? (
            <>
              <Avatar className="h-4 w-4 shrink-0">
                <AvatarImage
                  src={selectedUser.image ?? ""}
                  alt={selectedUser.name}
                />
                <AvatarFallback className="text-[10px] font-medium border border-border/30">
                  {getInitials(selectedUser.name)}
                </AvatarFallback>
              </Avatar>
              <span className="max-w-32 truncate">
                {selectedUser.name ||
                  t("common:modals.createTask.assignUnassigned")}
              </span>
            </>
          ) : (
            <>
              <UserIcon className="size-3.5 shrink-0" />
              <span>{t("common:modals.createTask.assign")}</span>
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-1" align="start">
        <div className="max-h-60 space-y-0.5 overflow-y-auto">
          <button
            type="button"
            className="flex h-8 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent/50 focus-visible:bg-accent/50"
            onClick={() => {
              onChange("");
              onOpenChange(false);
            }}
          >
            <div
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-muted"
              title={t("common:modals.createTask.assignUnassignedTitle")}
            >
              <UserIcon
                aria-hidden="true"
                className="size-3 text-muted-foreground"
              />
            </div>
            <span className="truncate text-sm">
              {t("common:modals.createTask.assignUnassigned")}
            </span>
            {!selectedUser && <Check className="ml-auto h-4 w-4 shrink-0" />}
          </button>
          {options.map((member) => (
            <button
              key={member.id}
              type="button"
              className="flex h-8 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent/50 focus-visible:bg-accent/50"
              onClick={() => {
                onChange(member.id);
                onOpenChange(false);
              }}
            >
              <Avatar className="h-6 w-6 shrink-0">
                <AvatarImage src={member.image ?? ""} alt={member.name} />
                <AvatarFallback className="text-xs font-medium border border-border/30">
                  {getInitials(member.name)}
                </AvatarFallback>
              </Avatar>
              <span className="truncate text-sm">{member.name}</span>
              {selectedUser?.id === member.id && (
                <Check className="ml-auto h-4 w-4 shrink-0" />
              )}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
