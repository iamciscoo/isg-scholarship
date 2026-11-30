import { Text } from "@/lib/i18n/workspace-text";
import { Button } from "@/components/ui/button";
import { saveNotificationGroups } from "./group-actions";
import { groupTitle, notificationTopics, type NotificationGroupTitles } from "./templates";

export function TemplateGroupEditor({ groups }: { groups: NotificationGroupTitles }) {
  return (
    <details className="template-group-editor">
      <summary>
        <Text>{"Rename template groups"}</Text>
      </summary>
      <form action={saveNotificationGroups} className="form-stack">
        <div className="template-group-grid">
          {Object.entries(notificationTopics).map(([id, label]) => (
            <label className="field" key={id}>
              <Text>{label}</Text>
              <input
                name={id}
                defaultValue={groupTitle(groups, id as keyof typeof notificationTopics)}
                minLength={3}
                maxLength={60}
                required
              />
            </label>
          ))}
        </div>
        <Button size="sm">
          <Text>{"Save group names"}</Text>
        </Button>
      </form>
    </details>
  );
}