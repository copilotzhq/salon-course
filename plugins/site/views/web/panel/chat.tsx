import type { ViewContext } from "pairz";
import type { Message } from "pairz/plugins/agents";
import { Card, Stack, Text } from "pairz/web";
import { Say } from "../../../lib/web/say.tsx";

/**
 * A visitor's chat (its `_id`), as they read it: what's been said, and where they write. The rules
 * keep the concierge's private steps (its tools' calls) out of what they read.
 */
export default function chat(item: { _id: string }, ctx: ViewContext) {
  const messages = ctx.db.collection<Message>("message");
  const said = messages.find({ thread: item._id }, { sort: { at: 1 } });
  const lines = (said.value ?? []).filter((m) => m.text);
  return (
    <Card title="Your chat">
      <Stack gap="md">
        {lines.map((m) => (
          <Stack key={m._id} gap="xs" align={m.from === ctx.viewer?.name ? "end" : "start"}>
            <Text size="sm" tone="muted">
              {m.from === ctx.viewer?.name ? "You" : "The concierge"}
            </Text>
            <Text>{m.text}</Text>
          </Stack>
        ))}
        <Say send={(text) => ctx.call("chat.send", { thread: item._id, text })} />
      </Stack>
    </Card>
  );
}
