import type { ViewContext } from "pairz";
import { Button, Card, Page, Screen, Split, Stack, Text, Toasts } from "pairz/web";
import type { ReactNode } from "react";
import { Say } from "../../lib/web/say.tsx";

/** A membership: a chat shared with a contact alone is theirs, `on: "thread"`. */
type Member = { member: string; space: string; on?: string };

/**
 * The salon's site, the page at `/` for its visitors. Before their first message, a field to
 * write it; from then on, their chat beside their bookings. A visitor is a contact: everything
 * here reads as them, so they reach their chat and their bookings, and nothing else.
 */
export default function site(_where: unknown, ctx: ViewContext<ReactNode>) {
  if (ctx.viewer?.kind === "person") {
    return (
      <Screen>
        <Card title="You work here">
          <Button href="/space/desk">Open the desk</Button>
        </Card>
      </Screen>
    );
  }
  // Their chat, once their first message made it: the chat shared with them.
  const mine = ctx.db.collection<Member>("member").find({ member: ctx.viewer?.name ?? "" });
  const chat = mine.value?.find((m) => m.on === "thread")?.space.replace(/^thread:/, "");
  if (!chat) {
    return (
      <Page title="The salon" width="md">
        <Card title="Book a time">
          <Stack gap="md">
            <Text>Ask for a time. The concierge answers, and you can book beside the chat.</Text>
            <Say send={(text) => ctx.call("chat.send", { text })} />
          </Stack>
        </Card>
        <Toasts />
      </Page>
    );
  }
  return (
    <Page title="The salon" width="lg">
      <Split aside={ctx.show("panel:my-bookings", { _id: chat })} label="Your bookings">
        {ctx.show("panel:chat", { _id: chat })}
      </Split>
      <Toasts />
    </Page>
  );
}
