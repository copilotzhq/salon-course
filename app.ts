import { identity } from "pairz/plugins/access/identity";
import { devSignIn } from "pairz/plugins/access/dev";
import orders from "#pairz/plugins/orders/mod.ts";

export function plugins() {
  return [identity, devSignIn, orders];
}
