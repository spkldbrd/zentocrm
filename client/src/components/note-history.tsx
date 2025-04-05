import { NoteHistoryEntry } from "@shared/schema";
import { formatRelativeDate } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface NoteHistoryProps {
  notes: NoteHistoryEntry[];
}

export default function NoteHistory({ notes }: NoteHistoryProps) {
  if (!notes || notes.length === 0) {
    return (
      <div className="text-sm text-muted-foreground italic py-2">
        No previous notes found.
      </div>
    );
  }

  return (
    <div className="note-history mt-3">
      <h4 className="text-sm font-medium text-muted-foreground mb-2">Previous Notes</h4>
      <ScrollArea className="h-[200px] rounded-md border p-4">
        <div className="space-y-4">
          {notes.map((note, index) => (
            <div key={index} className="space-y-1">
              <div className="text-sm bg-muted/50 p-3 rounded-md">
                {note.content}
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{note.userName || "Unknown user"}</span>
                <span>{formatRelativeDate(note.timestamp)}</span>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}