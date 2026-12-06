# AGENTS.md

This app runs on Pairz 1 (`"pairz": "^1.0.0-rc.92"`). Read node_modules/pairz/AGENTS.md first;
node_modules/pairz/llms.txt lists the installed guides.

- `npm test` runs offline. Run `npm run build` after editing declarations. `npm run check` checks
  generated files, types, unused code, lint, formatting and the plugin's declaration.
- `app.ts` lists the plugins in order. Each file in a plugin's primitive folders default-exports its
  declaration. Put React components in `lib/web/`.
- Plain saves write the collection. Actions hold business logic. Keep access rules at the data
  (`shared` first, then a `guard`). Give each tool a `tool:<name>` View.
