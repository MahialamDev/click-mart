import { getCurrentUser } from "@/lib/auth";
import { ApiError } from "@/lib/api-response";

export async function requireUserRole(...roles: string[]) {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiError("Authentication is required.", 401);
  }
  if (roles.length > 0 && !roles.includes(user.role)) {
    throw new ApiError("You do not have permission to perform this action.", 403);
  }
  return user;
}
