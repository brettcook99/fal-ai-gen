"use client";

import { createFalClient } from "@fal-ai/client";
import { falProxyUrl, shouldUseStoredFalKey } from "./app-config";

type AspectRatio = "16:9" | "9:16" | "1:1";

type SubmissionMediaType = ApiInfo["category"];

type SubmissionGenerateData = {
  prompt?: string;
  image?: File | string | null;
  video_url?: File | string | null;
  audio_url?: File | string | null;
  reference_audio_url?: File | string | null;
  duration?: number | string;
  voice?: string;
  images?: {
    start_frame_num: number;
    image_url: string | File;
  }[];
  advanced_camera_control?: {
    movement_value: number;
    movement_type: string;
  };
};

export type PreparedEndpointJob = {
  endpointId: string;
  endpointLabel: string;
  input: Record<string, unknown>;
  adjustments: string[];
};

export type PreparedEndpointSkip = {
  endpointId: string;
  endpointLabel: string;
  input: Record<string, unknown>;
  reason: string;
  adjustments: string[];
};

export type PreparedEndpointSubmission =
  | {
      status: "ready";
      job: PreparedEndpointJob;
    }
  | {
      status: "skipped";
      job: PreparedEndpointSkip;
    };

export const fal = createFalClient({
  credentials: () => {
    if (!shouldUseStoredFalKey || typeof window === "undefined") {
      return "";
    }

    return window.localStorage.getItem("falKey") ?? "";
  },
  proxyUrl: falProxyUrl,
});

export type InputAsset =
  | "video"
  | "image"
  | "audio"
  | {
      type: "video" | "image" | "audio";
      key: string;
    };

export type ApiInfo = {
  endpointId: string;
  label: string;
  description: string;
  cost: string;
  inferenceTime?: string;
  pickerGroup?: "featured" | "latest";
  imageToVideoEndpointId?: string;
  inputMap?: Record<string, string>;
  inputAsset?: InputAsset[];
  initialInput?: Record<string, unknown>;
  imageAspectRatioInput?: "image_size" | "aspect_ratio";
  videoAspectRatioInput?: "aspect_ratio" | "video_size" | "none";
  cameraControl?: boolean;
  imageForFrame?: boolean;
  category: "image" | "video" | "music" | "voiceover";
  prompt?: boolean;
};

const aspectRatioMap: Record<
  AspectRatio,
  {
    image: string;
    video: string;
    videoSize: string;
  }
> = {
  "16:9": {
    image: "landscape_16_9",
    video: "16:9",
    videoSize: "landscape_16_9",
  },
  "9:16": {
    image: "portrait_16_9",
    video: "9:16",
    videoSize: "portrait_16_9",
  },
  "1:1": {
    image: "square_hd",
    video: "1:1",
    videoSize: "square_hd",
  },
};

export const AVAILABLE_ENDPOINTS: ApiInfo[] = [
  {
    endpointId: "openai/gpt-image-2",
    label: "ChatGPT Images 2.0",
    description:
      "OpenAI's latest image model with strong prompt adherence, detail, and typography.",
    cost: "",
    category: "image",
    pickerGroup: "featured",
    initialInput: {
      quality: "high",
      output_format: "png",
    },
  },
  {
    endpointId: "fal-ai/nano-banana-pro",
    label: "Nano Banana Pro",
    description:
      "Google's current high-end image generator with strong realism and text handling.",
    cost: "",
    category: "image",
    pickerGroup: "featured",
    imageAspectRatioInput: "aspect_ratio",
    initialInput: {
      resolution: "1K",
      output_format: "png",
    },
  },
  {
    endpointId: "fal-ai/nano-banana-2",
    label: "Nano Banana 2",
    description:
      "Google's fast state-of-the-art image model for quick, high-quality generations.",
    cost: "",
    category: "image",
    pickerGroup: "latest",
    imageAspectRatioInput: "aspect_ratio",
    initialInput: {
      resolution: "1K",
      limit_generations: true,
      output_format: "png",
    },
  },
  {
    endpointId: "fal-ai/flux-2-pro",
    label: "FLUX.2 Pro",
    description:
      "Premium FLUX image generation tuned for detail, realism, and polished outputs.",
    cost: "",
    category: "image",
    pickerGroup: "featured",
  },
  {
    endpointId: "fal-ai/flux-2-flex",
    label: "FLUX.2 Flex",
    description:
      "Fast premium FLUX generation with strong text rendering and controllability.",
    cost: "",
    category: "image",
  },
  {
    endpointId: "fal-ai/qwen-image",
    label: "Qwen Image",
    description:
      "Strong prompt following and text rendering for complex graphic and scene requests.",
    cost: "",
    category: "image",
    pickerGroup: "featured",
  },
  {
    endpointId: "fal-ai/nucleus-image",
    label: "Nucleus Image",
    description:
      "Sparse-MoE image generation with clean composition, strong adherence, and current-generation quality.",
    cost: "",
    category: "image",
    pickerGroup: "latest",
    imageAspectRatioInput: "aspect_ratio",
    initialInput: {
      output_format: "png",
      enable_safety_checker: true,
    },
  },
  {
    endpointId: "fal-ai/ernie-image",
    label: "ERNIE Image",
    description:
      "Baidu's multilingual image generator with built-in prompt expansion and strong text rendering.",
    cost: "",
    category: "image",
    pickerGroup: "latest",
    initialInput: {
      output_format: "png",
      enable_prompt_expansion: true,
    },
  },
  {
    endpointId: "fal-ai/recraft/v4/pro/text-to-image",
    label: "Recraft V4 Pro",
    description:
      "Designer-oriented image generation with refined composition and brand-friendly aesthetics.",
    cost: "",
    category: "image",
    pickerGroup: "featured",
  },
  {
    endpointId: "fal-ai/recraft/v3/text-to-image",
    label: "Recraft V3",
    description:
      "High-performing design and typography model with vector and brand style strengths.",
    cost: "",
    category: "image",
  },
  {
    endpointId: "bria/fibo/generate",
    label: "BRIA FIBO",
    description:
      "Licensed-data image generation with strong enterprise safety and structured control.",
    cost: "",
    category: "image",
    imageAspectRatioInput: "aspect_ratio",
    inputAsset: ["image"],
    initialInput: {
      resolution: "1MP",
    },
  },
  {
    endpointId: "imagineart/imagineart-2.0-preview/text-to-image",
    label: "ImagineArt 2.0",
    description:
      "Recent high-fidelity visual reasoning model with cinematic styling and strong aesthetics.",
    cost: "",
    category: "image",
    pickerGroup: "latest",
    imageAspectRatioInput: "aspect_ratio",
    initialInput: {
      resolution: "2K",
    },
  },
  {
    endpointId: "fal-ai/veo3.1",
    label: "Veo 3.1",
    description:
      "Google's flagship video model with native audio, high realism, and strong motion quality.",
    cost: "",
    category: "video",
    pickerGroup: "featured",
    inputAsset: ["image"],
    imageToVideoEndpointId: "fal-ai/veo3.1/image-to-video",
    inputMap: {
      seconds_total: "duration",
    },
    initialInput: {
      duration: "8s",
      resolution: "720p",
      generate_audio: true,
    },
  },
  {
    endpointId: "fal-ai/veo3.1/fast",
    label: "Veo 3.1 Fast",
    description:
      "Lower-latency Veo 3.1 for fast iteration while keeping current-generation quality.",
    cost: "",
    category: "video",
    pickerGroup: "latest",
    inputAsset: ["image"],
    imageToVideoEndpointId: "fal-ai/veo3.1/fast/image-to-video",
    inputMap: {
      seconds_total: "duration",
    },
    initialInput: {
      duration: "8s",
      resolution: "720p",
      generate_audio: true,
    },
  },
  {
    endpointId: "fal-ai/sora-2/text-to-video/pro",
    label: "Sora 2 Pro",
    description:
      "OpenAI's premium Sora endpoint for richly detailed video with audio and strong motion.",
    cost: "",
    category: "video",
    pickerGroup: "featured",
    inputAsset: ["image"],
    imageToVideoEndpointId: "fal-ai/sora-2/image-to-video/pro",
    inputMap: {
      seconds_total: "duration",
    },
    initialInput: {
      duration: 4,
      resolution: "1080p",
    },
  },
  {
    endpointId: "fal-ai/sora-2/text-to-video",
    label: "Sora 2",
    description:
      "OpenAI's current Sora endpoint for high-quality text and image conditioned video.",
    cost: "",
    category: "video",
    pickerGroup: "featured",
    inputAsset: ["image"],
    imageToVideoEndpointId: "fal-ai/sora-2/image-to-video",
    inputMap: {
      seconds_total: "duration",
    },
    initialInput: {
      duration: 4,
    },
  },
  {
    endpointId: "bytedance/seedance-2.0/text-to-video",
    label: "Seedance 2.0",
    description:
      "ByteDance's flagship cinematic video model with native audio and strong physics.",
    cost: "",
    category: "video",
    pickerGroup: "featured",
    inputAsset: ["image"],
    imageToVideoEndpointId: "bytedance/seedance-2.0/image-to-video",
    inputMap: {
      seconds_total: "duration",
    },
    initialInput: {
      duration: "auto",
      resolution: "720p",
      generate_audio: true,
    },
  },
  {
    endpointId: "bytedance/seedance-2.0/fast/text-to-video",
    label: "Seedance 2.0 Fast",
    description:
      "Fast Seedance tier for lower latency while keeping modern cinematic video quality.",
    cost: "",
    category: "video",
    pickerGroup: "latest",
    inputAsset: ["image"],
    imageToVideoEndpointId: "bytedance/seedance-2.0/fast/image-to-video",
    inputMap: {
      seconds_total: "duration",
    },
    initialInput: {
      duration: "auto",
      resolution: "720p",
      generate_audio: true,
    },
  },
  {
    endpointId: "fal-ai/kling-video/v3/pro/image-to-video",
    label: "Kling 3.0 Pro",
    description:
      "Newest Kling flagship image-to-video model with stronger motion consistency, native audio, and cinematic visuals.",
    cost: "",
    category: "video",
    pickerGroup: "latest",
    inputAsset: ["image"],
    inputMap: {
      image_url: "start_image_url",
      seconds_total: "duration",
    },
    videoAspectRatioInput: "none",
    initialInput: {
      duration: "5",
      generate_audio: true,
    },
  },
  {
    endpointId: "fal-ai/kling-video/v2.5-turbo/pro/text-to-video",
    label: "Kling 2.5 Turbo Pro",
    description:
      "Top-tier Kling text-to-video with fluid motion, cinematic framing, and strong prompt precision.",
    cost: "",
    category: "video",
    pickerGroup: "featured",
    inputAsset: ["image"],
    imageToVideoEndpointId: "fal-ai/kling-video/v2.5-turbo/pro/image-to-video",
    inputMap: {
      seconds_total: "duration",
    },
    initialInput: {
      duration: "5",
    },
  },
  {
    endpointId: "fal-ai/kling-video/v2.6/pro/text-to-video",
    label: "Kling 2.6 Pro",
    description:
      "Refined Kling tier with cinematic motion, native audio, and a safer default path for prompt-only or image-driven runs.",
    cost: "",
    category: "video",
    pickerGroup: "latest",
    inputAsset: ["image"],
    imageToVideoEndpointId: "fal-ai/kling-video/v2.6/pro/image-to-video",
    inputMap: {
      image_url: "start_image_url",
      seconds_total: "duration",
    },
    initialInput: {
      duration: "5",
      generate_audio: true,
    },
  },
  {
    endpointId: "fal-ai/pixverse/c1/text-to-video",
    label: "PixVerse C1",
    description:
      "Film-grade video generation with native audio, broad aspect ratios, and strong image animation.",
    cost: "",
    category: "video",
    pickerGroup: "featured",
    inputAsset: ["image"],
    imageToVideoEndpointId: "fal-ai/pixverse/c1/image-to-video",
    inputMap: {
      seconds_total: "duration",
    },
    initialInput: {
      duration: 5,
      resolution: "720p",
    },
  },
  {
    endpointId: "fal-ai/pixverse/v6/text-to-video",
    label: "PixVerse V6",
    description:
      "PixVerse's latest flagship with 1080p support, native audio, longer durations, and stronger cinematic prompt rendering.",
    cost: "",
    category: "video",
    pickerGroup: "latest",
    inputAsset: ["image"],
    imageToVideoEndpointId: "fal-ai/pixverse/v6/image-to-video",
    inputMap: {
      seconds_total: "duration",
    },
    initialInput: {
      duration: 5,
      resolution: "720p",
      generate_audio_switch: true,
      thinking_type: "auto",
    },
  },
  {
    endpointId: "fal-ai/ltx-2-19b/image-to-video",
    label: "LTX-2",
    description:
      "Open-source LTX-2 image-to-video with native audio, promptable camera motion, and strong coherence.",
    cost: "",
    category: "video",
    pickerGroup: "latest",
    inputAsset: ["image"],
    videoAspectRatioInput: "video_size",
    initialInput: {
      generate_audio: true,
      video_quality: "high",
    },
  },
  {
    endpointId: "fal-ai/wan/v2.2-a14b/image-to-video",
    label: "Wan 2.2 Image-to-Video",
    description:
      "Recent Wan image-to-video model with strong visual quality, motion diversity, and prompt control.",
    cost: "",
    category: "video",
    pickerGroup: "latest",
    inputAsset: ["image"],
    initialInput: {
      resolution: "720p",
      aspect_ratio: "auto",
    },
  },
  {
    endpointId: "fal-ai/minimax/hailuo-02/standard/image-to-video",
    label: "MiniMax Hailuo 02",
    description:
      "Current MiniMax image-to-video endpoint with solid motion quality and fast, reliable iteration.",
    cost: "",
    category: "video",
    pickerGroup: "latest",
    inputAsset: ["image"],
    inputMap: {
      seconds_total: "duration",
    },
    initialInput: {
      duration: "6",
      resolution: "768P",
      prompt_optimizer: true,
    },
  },
  {
    endpointId: "fal-ai/minimax-music",
    label: "Minimax Music",
    description:
      "Advanced AI techniques to create high-quality, diverse musical compositions",
    cost: "",
    category: "music",
    inputAsset: [
      {
        type: "audio",
        key: "reference_audio_url",
      },
    ],
  },
  {
    endpointId: "fal-ai/mmaudio-v2",
    label: "MMAudio V2",
    description:
      "MMAudio generates synchronized audio given video and/or text inputs. It can be combined with video models to get videos with audio.",
    cost: "",
    inputAsset: ["video"],
    category: "video",
  },
  {
    endpointId: "fal-ai/sync-lipsync",
    label: "sync.so -- lipsync 1.8.0",
    description:
      "Generate realistic lipsync animations from audio using advanced algorithms for high-quality synchronization.",
    cost: "",
    inputAsset: ["video", "audio"],
    category: "video",
  },
  {
    endpointId: "fal-ai/stable-audio",
    label: "Stable Audio",
    description: "Stable Diffusion music creation with high-quality tracks",
    cost: "",
    category: "music",
  },
  {
    endpointId: "fal-ai/playht/tts/v3",
    label: "PlayHT TTS v3",
    description: "Fluent and faithful speech with flow matching",
    cost: "",
    category: "voiceover",
    initialInput: {
      voice: "Dexter (English (US)/American)",
    },
  },
  {
    endpointId: "fal-ai/playai/tts/dialog",
    label: "PlayAI Text-to-Speech Dialog",
    description:
      "Generate natural-sounding multi-speaker dialogues. Perfect for expressive outputs, storytelling, games, animations, and interactive media.",
    cost: "",
    category: "voiceover",
    inputMap: {
      prompt: "input",
    },
    initialInput: {
      voices: [
        {
          voice: "Jennifer (English (US)/American)",
          turn_prefix: "Speaker 1: ",
        },
        {
          voice: "Furio (English (IT)/Italian)",
          turn_prefix: "Speaker 2: ",
        },
      ],
    },
  },
  {
    endpointId: "fal-ai/f5-tts",
    label: "F5 TTS",
    description: "Fluent and faithful speech with flow matching",
    cost: "",
    category: "voiceover",
    initialInput: {
      ref_audio_url:
        "https://github.com/SWivid/F5-TTS/raw/21900ba97d5020a5a70bcc9a0575dc7dec5021cb/tests/ref_audio/test_en_1_ref_short.wav",
      ref_text: "Some call me nature, others call me mother nature.",
      model_type: "F5-TTS",
      remove_silence: true,
    },
  },
  {
    endpointId: "fal-ai/topaz/upscale/video",
    label: "Topaz Video Upscale",
    description:
      "Professional-grade video upscaling using Topaz technology. Enhance your videos with high-quality upscaling.",
    cost: "",
    category: "video",
    prompt: false,
    inputAsset: ["video"],
  },
];

function matchesEndpointId(endpoint: ApiInfo, endpointId: string) {
  return (
    endpoint.endpointId === endpointId ||
    endpoint.imageToVideoEndpointId === endpointId
  );
}

function getAssetType(asset: InputAsset): "image" | "video" | "audio" {
  return typeof asset === "string" ? asset : asset.type;
}

function mapInputKey(
  input: Record<string, unknown>,
  inputMap: Record<string, string>,
): Record<string, unknown> {
  const nextInput: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(input)) {
    const nextKey = inputMap[key] || key;

    if (!(nextKey in nextInput)) {
      nextInput[nextKey] = value;
    }
  }

  return nextInput;
}

function compactInput(input: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  );
}

function endpointSupportsAsset(
  endpoint: ApiInfo,
  assetType: "image" | "video" | "audio",
) {
  return (endpoint.inputAsset ?? []).some(
    (asset) => getAssetType(asset) === assetType,
  );
}

function getDurationSeed(endpoint: ApiInfo) {
  const initialInput = endpoint.initialInput ?? {};

  if (typeof initialInput.duration === "number") {
    return initialInput.duration;
  }

  if (typeof initialInput.duration === "string") {
    return initialInput.duration;
  }

  if (typeof initialInput.seconds_total === "number") {
    return initialInput.seconds_total;
  }

  if (typeof initialInput.seconds_total === "string") {
    return initialInput.seconds_total;
  }

  return undefined;
}

function normalizeDurationValue(
  rawDuration: number | string | undefined,
  endpoint: ApiInfo,
) {
  if (rawDuration === undefined || rawDuration === null || rawDuration === "") {
    return undefined;
  }

  const defaultDuration = getDurationSeed(endpoint);

  if (typeof rawDuration === "string" && rawDuration.toLowerCase() === "auto") {
    return typeof defaultDuration === "string" ? defaultDuration : rawDuration;
  }

  const durationValue =
    typeof rawDuration === "number"
      ? rawDuration
      : Number.parseInt(rawDuration.replace(/[^\d]/g, ""), 10);

  if (!Number.isFinite(durationValue)) {
    return defaultDuration;
  }

  if (typeof defaultDuration === "string") {
    if (defaultDuration === "auto") {
      return defaultDuration;
    }

    if (defaultDuration.endsWith("s")) {
      return `${durationValue}s`;
    }

    return `${durationValue}`;
  }

  return durationValue;
}

function resolveRequiredAssetTypes(
  endpoint: ApiInfo,
  submitEndpointId: string,
): Array<"image" | "video" | "audio"> {
  const requiredTypes = new Set<"image" | "video" | "audio">();

  if (
    submitEndpointId.includes("image-to-video") &&
    !endpoint.imageToVideoEndpointId
  ) {
    requiredTypes.add("image");
  }

  if (endpoint.prompt === false) {
    for (const asset of endpoint.inputAsset ?? []) {
      requiredTypes.add(getAssetType(asset));
    }
  }

  return Array.from(requiredTypes);
}

function buildSharedInput({
  endpoint,
  mediaType,
  generateData,
  aspectRatio,
  submitEndpointId,
  adjustments,
}: {
  endpoint: ApiInfo;
  mediaType: SubmissionMediaType;
  generateData: SubmissionGenerateData;
  aspectRatio?: AspectRatio;
  submitEndpointId: string;
  adjustments: string[];
}) {
  const sharedInput: Record<string, unknown> = {};

  if (endpoint.prompt !== false && generateData.prompt) {
    sharedInput.prompt = generateData.prompt;
  }

  if (aspectRatio) {
    if (mediaType === "image") {
      if (endpoint.imageAspectRatioInput === "aspect_ratio") {
        sharedInput.aspect_ratio = aspectRatio;
      } else {
        sharedInput.image_size = aspectRatioMap[aspectRatio].image;
      }
    }

    if (mediaType === "video") {
      const videoAspectRatioInput = endpoint.videoAspectRatioInput ?? "aspect_ratio";

      if (videoAspectRatioInput === "aspect_ratio") {
        sharedInput.aspect_ratio = aspectRatioMap[aspectRatio].video;
      }

      if (videoAspectRatioInput === "video_size") {
        sharedInput.video_size = aspectRatioMap[aspectRatio].videoSize;
      }
    }
  }

  const isPlaceholderVideoDuration =
    mediaType === "video" &&
    (generateData.duration === 30 || generateData.duration === "30") &&
    getDurationSeed(endpoint) !== undefined;
  const normalizedDuration = isPlaceholderVideoDuration
    ? undefined
    : normalizeDurationValue(generateData.duration, endpoint);

  if (mediaType !== "image" && normalizedDuration !== undefined) {
    sharedInput.seconds_total = normalizedDuration;
  }

  const supportsImageInput =
    endpointSupportsAsset(endpoint, "image") ||
    submitEndpointId.includes("image-to-video");

  if (generateData.image) {
    if (supportsImageInput) {
      sharedInput.image_url = generateData.image;
    } else {
      adjustments.push("dropped the image reference");
    }
  }

  if (generateData.video_url) {
    if (endpointSupportsAsset(endpoint, "video")) {
      sharedInput.video_url = generateData.video_url;
    } else {
      adjustments.push("dropped the video reference");
    }
  }

  if (generateData.audio_url) {
    if (endpointSupportsAsset(endpoint, "audio")) {
      sharedInput.audio_url = generateData.audio_url;
    } else {
      adjustments.push("dropped the audio reference");
    }
  }

  if (generateData.reference_audio_url) {
    sharedInput.reference_audio_url = generateData.reference_audio_url;
  }

  if (generateData.images) {
    if (endpoint.imageForFrame) {
      sharedInput.images = generateData.images;
    } else {
      adjustments.push("dropped frame-by-frame references");
    }
  }

  if (generateData.advanced_camera_control) {
    if (endpoint.cameraControl) {
      sharedInput.advanced_camera_control = generateData.advanced_camera_control;
    } else {
      adjustments.push("used the model's default camera behavior");
    }
  }

  if (endpoint.endpointId === "fal-ai/playht/tts/v3") {
    sharedInput.voice = generateData.voice;
    sharedInput.input = generateData.prompt;
  }

  return sharedInput;
}

function buildExtraInput(endpoint: ApiInfo, generateData: SubmissionGenerateData) {
  if (endpoint.endpointId === "fal-ai/f5-tts") {
    return {
      gen_text: generateData.prompt,
      ref_audio_url:
        "https://github.com/SWivid/F5-TTS/raw/21900ba97d5020a5a70bcc9a0575dc7dec5021cb/tests/ref_audio/test_en_1_ref_short.wav",
      ref_text: "Some call me nature, others call me mother nature.",
      model_type: "F5-TTS",
      remove_silence: true,
    };
  }

  return {};
}

export function findEndpointById(endpointId: string | null | undefined) {
  if (!endpointId) {
    return undefined;
  }

  return AVAILABLE_ENDPOINTS.find((endpoint) => matchesEndpointId(endpoint, endpointId));
}

export function resolveEndpointSubmissionId(
  endpoint: ApiInfo | undefined,
  hasImage: boolean,
) {
  if (!endpoint) {
    return AVAILABLE_ENDPOINTS[0].endpointId;
  }

  if (hasImage && endpoint.imageToVideoEndpointId) {
    return endpoint.imageToVideoEndpointId;
  }

  return endpoint.endpointId;
}

export function prepareEndpointSubmission({
  endpoint,
  mediaType,
  generateData,
  aspectRatio,
}: {
  endpoint: ApiInfo | undefined;
  mediaType: SubmissionMediaType;
  generateData: SubmissionGenerateData;
  aspectRatio?: AspectRatio;
}): PreparedEndpointSubmission {
  if (!endpoint) {
    return {
      status: "skipped",
      job: {
        endpointId: AVAILABLE_ENDPOINTS[0].endpointId,
        endpointLabel: "Unknown model",
        input: {},
        reason: "The selected model is no longer available.",
        adjustments: [],
      },
    };
  }

  const submitEndpointId = resolveEndpointSubmissionId(
    endpoint,
    Boolean(generateData.image) && mediaType === "video",
  );
  const adjustments: string[] = [];
  const sharedInput = buildSharedInput({
    endpoint,
    mediaType,
    generateData,
    aspectRatio,
    submitEndpointId,
    adjustments,
  });
  const input = compactInput({
    ...(endpoint.initialInput ?? {}),
    ...mapInputKey(sharedInput, endpoint.inputMap ?? {}),
    ...buildExtraInput(endpoint, generateData),
  });

  const requiredAssetTypes = resolveRequiredAssetTypes(endpoint, submitEndpointId);

  for (const assetType of requiredAssetTypes) {
    const hasAsset =
      (assetType === "image" && Boolean(generateData.image)) ||
      (assetType === "video" && Boolean(generateData.video_url)) ||
      (assetType === "audio" && Boolean(generateData.audio_url));

    if (!hasAsset) {
      return {
        status: "skipped",
        job: {
          endpointId: submitEndpointId,
          endpointLabel: endpoint.label,
          input,
          reason: `This model requires a ${assetType} reference.`,
          adjustments,
        },
      };
    }
  }

  return {
    status: "ready",
    job: {
      endpointId: submitEndpointId,
      endpointLabel: endpoint.label,
      input,
      adjustments,
    },
  };
}

export function restoreGenerateDataFromInput(
  input: Record<string, unknown> | undefined,
  endpoint: ApiInfo | undefined,
) {
  if (!input) {
    return {};
  }

  const inverseInputMap = Object.fromEntries(
    Object.entries(endpoint?.inputMap ?? {}).map(([from, to]) => [to, from]),
  ) as Record<string, string>;

  const restored: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(input)) {
    restored[inverseInputMap[key] ?? key] = value;
  }

  if (restored.seconds_total !== undefined && restored.duration === undefined) {
    restored.duration = restored.seconds_total;
  }

  if (typeof restored.image_url === "string" && restored.image === undefined) {
    restored.image = restored.image_url;
  }

  delete restored.seconds_total;
  delete restored.image_url;

  return restored;
}