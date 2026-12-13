import { getCurrentUser } from "@/actions/auth";
import { cache } from "react";

export const getCurrentUserCacheado = cache(async () => getCurrentUser());
