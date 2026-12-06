import type { ViewContext } from "pairz";
import { Page, Text } from "pairz/web";

export default function orders(_: unknown, ctx: ViewContext) {
  const pending = ctx.db.collection("order").query<number>("pending");
  return (
    <Page title="Orders">
      <Text>{pending.status === "ready" ? `Pending orders: ${pending.value}` : "Loading…"}</Text>
    </Page>
  );
}
