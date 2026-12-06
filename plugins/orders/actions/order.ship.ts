import { defineAction, failure } from "pairz";

export default defineAction({
  description: "Ship a pending order",
  run: async (ctx, { id }: { id: string }) => {
    const orders = ctx.db.collection("order");
    const result = await orders.updateOne({ _id: id, shipped: false }, { $set: { shipped: true } });
    if (!result.matchedCount) throw failure("invalid", "No pending order here.", { public: true });
    return { shipped: id };
  },
});
