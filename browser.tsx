import { web } from "pairz/web";
import { plugins } from "./front.ts";

await web({ root: document.getElementById("app")!, plugins });
