import { connect, type Plugins, type Runtime, setClientAddress } from "pairz";
import { LINKS } from "./kit.ts";

/** What an MCP server answers: a JSON-RPC result, or an error. */
export type Answer = {
  result?: {
    content?: { text: string }[];
    isError?: boolean;
    tools?: {
      name: string;
      description?: string;
      inputSchema?: { required?: string[] };
      _meta?: Record<string, unknown>;
    }[];
    contents?: { text: string; mimeType: string }[];
    _meta?: Record<string, unknown>;
  };
  error?: { code: number; message: string };
};

let ids = 0;

/**
 * An assistant (ChatGPT, Claude, any MCP client): JSON-RPC to the salon's MCP server through the
 * runtime's own `fetch`, with no port. With `session`, it names its conversation in every call,
 * as ChatGPT does; without, it's a client that doesn't (Claude Code, curl).
 */
export function assistant(runtime: Runtime, session?: string) {
  const rpc = async (method: string, params: Record<string, unknown> = {}): Promise<Answer> => {
    const response = await runtime.fetch(
      new Request(`${LINKS.origin}/mcp/salon`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          "mcp-protocol-version": "2025-11-25",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: ++ids,
          method,
          params: session ? { ...params, _meta: { "openai/session": session } } : params,
        }),
      }),
    );
    return (await response.json()) as Answer;
  };
  return {
    rpc,
    /** A tool call: what the model reads (`text`), whether it failed, and the whole answer. */
    call: async (name: string, args: Record<string, unknown> = {}) => {
      const answer = await rpc("tools/call", { name, arguments: args });
      return { text: answer.result?.content?.[0]?.text, failed: !!answer.result?.isError, answer };
    },
  };
}

/**
 * A browser on the salon's site: it comes in by the site's chat (`POST /web/site`), as the page
 * does first, keeps its cookie, and is a client as the page's host is, with the site's front ends.
 */
export async function visitor(runtime: Runtime, address: string, plugins: Plugins) {
  let cookie = "";
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    if (cookie) request.headers.set("cookie", cookie);
    const response = await runtime.fetch(setClientAddress(request, address));
    cookie = response.headers.getSetCookie()[0]?.split(";")[0] ?? cookie;
    return response;
  };
  const arrived = await fetch(`${LINKS.origin}/web/site`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: LINKS.origin },
    body: "{}",
  });
  if (arrived.status !== 200) throw new Error(`The site let nobody in: ${arrived.status}`);
  // Who it is, as the page's host asks before it connects: a contact.
  const { actor } = await (await fetch(`${LINKS.origin}/connect`, { method: "POST" })).json();
  const client = await connect(LINKS.origin, { over: "http", fetch, plugins });
  return Object.assign(client, { viewer: { kind: "contact", name: `contact:${actor.id}` } });
}
