import { generateReactHelpers } from "@uploadthing/react";

import { getApiUrl } from "../config/api";

export const { useUploadThing, uploadFiles } = generateReactHelpers({
  url: getApiUrl("api/uploadthing")
});
