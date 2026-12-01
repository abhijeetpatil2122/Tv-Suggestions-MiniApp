import { handleBotRoute } from "./[...path]";

export default async function handler(req: any, res: any) {
  return handleBotRoute(req, res, "prepare-share");
}
