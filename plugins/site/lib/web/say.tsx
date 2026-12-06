import { Button, Form, Input } from "pairz/web";
import { type ReactNode, useState } from "react";

/** Where a visitor writes: what they send goes to their chat. A component: it holds the draft. */
export function Say({ send }: { send(text: string): Promise<unknown> }): ReactNode {
  const [text, setText] = useState("");
  const submit = async () => {
    if (!text.trim()) return;
    await send(text.trim());
    setText("");
  };
  return (
    <Form onSubmit={submit}>
      <Input
        aria-label="Your message"
        placeholder="Is Friday afternoon free?"
        value={text}
        onChange={(event) => setText(event.target.value)}
        addonEnd={
          <Button type="submit" variant="primary">
            Send
          </Button>
        }
      />
    </Form>
  );
}
