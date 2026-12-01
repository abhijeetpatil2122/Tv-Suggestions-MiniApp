import { handleBotRoute } from "../../lib/bot";

export default async function handler(req: any, res: any) {
  return handleBotRoute(req, res, "set-webhook");
}
