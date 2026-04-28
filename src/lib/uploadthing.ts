import {
  generateReactHelpers,
  generateUploadDropzone,
} from "@uploadthing/react";

import type { OurFileRouter } from "@/app/api/uploadthing/core";
import { uploadthingApiUrl } from "./app-config";

export const UploadDropzone = generateUploadDropzone<OurFileRouter>({
  url: uploadthingApiUrl,
});

export const { useUploadThing, uploadFiles } = generateReactHelpers<
  OurFileRouter
>({
  url: uploadthingApiUrl,
});
