import { requireUserRole } from "@/lib/api-auth";
import { ApiError, sendResponse, withErrorHandler } from "@/lib/api-response";
import { getCourierCredentials, pathaoRequest } from "@/lib/courier";

export const GET = withErrorHandler(async (request: Request) => {
  const user = await requireUserRole("ADMIN", "SELLER");
  const credentials = await getCourierCredentials(user);
  if (!credentials) throw new ApiError("Save Pathao settings before loading locations.", 409);

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  let path: string;
  if (type === "cities") {
    path = "/aladdin/api/v1/city-list";
  } else if (type === "zones") {
    const cityId = searchParams.get("cityId");
    if (!cityId || !/^\d+$/.test(cityId)) {
      throw new ApiError("A valid Pathao city ID is required.", 400);
    }
    path = `/aladdin/api/v1/cities/${cityId}/zone-list`;
  } else if (type === "areas") {
    const zoneId = searchParams.get("zoneId");
    if (!zoneId || !/^\d+$/.test(zoneId)) {
      throw new ApiError("A valid Pathao zone ID is required.", 400);
    }
    path = `/aladdin/api/v1/zones/${zoneId}/area-list`;
  } else {
    throw new ApiError("Location type must be cities, zones, or areas.", 400);
  }

  const payload = await pathaoRequest(credentials, path);
  if (typeof payload !== "object" || payload === null || !("data" in payload)) {
    throw new ApiError("Pathao returned an invalid location response.", 502);
  }
  const outerData = payload.data;
  const locations =
    typeof outerData === "object" &&
    outerData !== null &&
    "data" in outerData &&
    Array.isArray(outerData.data)
      ? outerData.data
      : Array.isArray(outerData)
        ? outerData
        : null;
  if (!locations) {
    throw new ApiError("Pathao returned an invalid location list.", 502);
  }
  return sendResponse({
    success: true,
    statusCode: 200,
    message: "Pathao locations fetched successfully.",
    data: locations,
  });
});
