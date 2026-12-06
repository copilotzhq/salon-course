# The salon, the course

The code of Pairz's [Getting Started](https://github.com/pairzhq/pairz/blob/main/docs/getting-started.md): one app, for people
and for AI. You build a salon's bookings. Its staff book on a web page, its own agent books in a
chat, and ChatGPT, Claude and Gemini book over MCP. Then a widget in the assistant, a chat on the
salon's site and WhatsApp. Every way in calls the same Actions, under the same rules, and the
record says who did what, for whom.

Each chapter is a tag (`chapter-1`, `chapter-2`…), from `chapter-0`, the app as
`npx pairz@next init salon` makes it. To start a chapter where the last one ended:

```sh
git clone https://github.com/copilotzhq/salon-course && cd salon-course
git switch -c my-salon chapter-1
npm ci
npm run check
```

Each tag's `package-lock.json` pins the Pairz and the packages it was checked with, so `npm ci`
installs exactly those. `npm update` moves to the newest Pairz 1 (then `npx pairz gen`, if
`npm run check` asks for it).

Node 24 or newer. No test needs a key or the network. `OPENAI_API_KEY` in `.env` (see
`.env.example`, from chapter 4) puts the salon's agent on OpenAI; without it, agents answer with
Pairz's offline model, which calls a tool when your message names it ("list slots").
