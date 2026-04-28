"use client";

import { useJobCreator } from "@/data/mutations";
import { queryKeys, useProject, useProjectMediaItems } from "@/data/queries";
import type { MediaItem } from "@/data/schema";
import {
  type GenerateData,
  type MediaType,
  useProjectId,
  useVideoProjectStore,
} from "@/data/store";
import {
  AVAILABLE_ENDPOINTS,
  findEndpointById,
  prepareEndpointSubmission,
  type PreparedEndpointJob,
  type PreparedEndpointSkip,
  type InputAsset,
} from "@/lib/fal";
import {
  CheckIcon,
  ChevronsUpDownIcon,
  ImageIcon,
  MicIcon,
  MusicIcon,
  LoaderCircleIcon,
  VideoIcon,
  ArrowLeft,
  TrashIcon,
  WandSparklesIcon,
  XIcon,
} from "lucide-react";
import { MediaItemRow } from "./media-panel";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

import { Fragment, useEffect, useMemo, useState } from "react";
import { useUploadThing } from "@/lib/uploadthing";
import type { ClientUploadedFileData } from "uploadthing/types";
import { db } from "@/data/db";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  assetKeyMap,
  cn,
  getAssetKey,
  getAssetType,
  resolveMediaUrl,
} from "@/lib/utils";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "./ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { enhancePrompt } from "@/lib/prompt";
import { WithTooltip } from "./ui/tooltip";
import { Label } from "./ui/label";
import { VoiceSelector } from "./playht/voice-selector";
import { LoadingIcon } from "./ui/icons";
import { getMediaMetadata } from "@/lib/ffmpeg";
import CameraMovement from "./camera-control";
import VideoFrameSelector from "./video-frame-selector";

type ModelEndpointPickerProps = {
  mediaType: MediaType;
  value: string;
  values: string[];
  onValueChange: (value: string) => void;
  onValuesChange: (values: string[]) => void;
};

const pickerBadgeByGroup = {
  featured: {
    label: "Featured",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  },
  latest: {
    label: "Latest",
    className:
      "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-200",
  },
} as const;

function ModelEndpointPicker({
  mediaType,
  value,
  values,
  onValueChange,
  onValuesChange,
}: ModelEndpointPickerProps) {
  const [open, setOpen] = useState(false);
  const endpointGroups = useMemo(
    () =>
      [
        {
          key: "featured",
          label: "Featured",
          endpoints: AVAILABLE_ENDPOINTS.filter(
            (endpoint) =>
              endpoint.category === mediaType && endpoint.pickerGroup === "featured",
          ),
        },
        {
          key: "latest",
          label: "Latest Releases",
          endpoints: AVAILABLE_ENDPOINTS.filter(
            (endpoint) =>
              endpoint.category === mediaType && endpoint.pickerGroup === "latest",
          ),
        },
        {
          key: "all",
          label: "More Models",
          endpoints: AVAILABLE_ENDPOINTS.filter(
            (endpoint) =>
              endpoint.category === mediaType &&
              endpoint.pickerGroup !== "featured" &&
              endpoint.pickerGroup !== "latest",
          ),
        },
      ].filter((group) => group.endpoints.length > 0),
    [mediaType],
  );

  const showGroupLabels = endpointGroups.length > 1;
  const supportsBatchSelection = mediaType === "image" || mediaType === "video";
  const activeEndpoint = findEndpointById(value);

  if (!supportsBatchSelection) {
    return (
      <Select
        value={value}
        onValueChange={(nextValue) => {
          onValuesChange([nextValue]);
          onValueChange(nextValue);
        }}
      >
        <SelectTrigger className="text-base w-full minw-56 font-semibold">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {endpointGroups.map((group, groupIndex) => (
            <Fragment key={group.key}>
              <SelectGroup key={group.key}>
                {showGroupLabels ? (
                  <SelectLabel className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    {group.label}
                  </SelectLabel>
                ) : null}
                {group.endpoints.map((endpoint) => (
                  <SelectItem key={endpoint.endpointId} value={endpoint.endpointId}>
                    <div className="flex flex-row items-center gap-2">
                      <span>{endpoint.label}</span>
                      {endpoint.pickerGroup ? (
                        <Badge
                          variant="outline"
                          className={cn(
                            "h-5 rounded-full px-2 text-[10px] font-semibold uppercase tracking-[0.14em]",
                            pickerBadgeByGroup[endpoint.pickerGroup].className,
                          )}
                        >
                          {pickerBadgeByGroup[endpoint.pickerGroup].label}
                        </Badge>
                      ) : null}
                    </div>
                  </SelectItem>
                ))}
              </SelectGroup>
              {groupIndex < endpointGroups.length - 1 ? <SelectSeparator /> : null}
            </Fragment>
          ))}
        </SelectContent>
      </Select>
    );
  }

  const buttonLabel =
    values.length === 0
      ? `Select ${mediaType} models`
      : values.length === 1
        ? activeEndpoint?.label ?? findEndpointById(values[0])?.label ?? "1 model selected"
        : `${values.length} models selected`;

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="h-auto w-full min-w-56 items-center justify-between gap-3 py-3 text-left"
          role="combobox"
          aria-expanded={open}
        >
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-semibold text-base">{buttonLabel}</span>
            {values.length > 1 && activeEndpoint ? (
              <span className="truncate text-xs text-muted-foreground">
                {activeEndpoint.label} is active
              </span>
            ) : null}
          </div>
          <ChevronsUpDownIcon className="shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[360px] p-0" align="start">
        <Command>
          <CommandInput
            placeholder={`Search ${mediaType} models...`}
            className="h-9"
          />
          <CommandList className="max-h-80 overflow-y-auto">
            <CommandEmpty>No model found.</CommandEmpty>
            {endpointGroups.map((group, groupIndex) => (
              <Fragment key={group.key}>
                <CommandGroup heading={showGroupLabels ? group.label : undefined}>
                  {group.endpoints.map((endpoint) => {
                    const isSelected = values.includes(endpoint.endpointId);
                    const isActive = isSelected && value === endpoint.endpointId;

                    return (
                      <CommandItem
                        key={endpoint.endpointId}
                        value={endpoint.endpointId}
                        onSelect={() => {
                          const nextValues = isSelected
                            ? values.filter((selectedId) => selectedId !== endpoint.endpointId)
                            : [...values, endpoint.endpointId];

                          onValuesChange(nextValues);

                          if (!isSelected) {
                            onValueChange(endpoint.endpointId);
                            return;
                          }

                          if (isActive && nextValues.length > 0) {
                            onValueChange(nextValues[nextValues.length - 1]);
                          }
                        }}
                      >
                        <CheckIcon
                          className={cn(
                            "mr-2 h-4 w-4 shrink-0",
                            isSelected ? "opacity-100" : "opacity-0",
                          )}
                        />
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <span className="truncate">{endpoint.label}</span>
                          {endpoint.pickerGroup ? (
                            <Badge
                              variant="outline"
                              className={cn(
                                "h-5 rounded-full px-2 text-[10px] font-semibold uppercase tracking-[0.14em]",
                                pickerBadgeByGroup[endpoint.pickerGroup].className,
                              )}
                            >
                              {pickerBadgeByGroup[endpoint.pickerGroup].label}
                            </Badge>
                          ) : null}
                          {isActive ? (
                            <Badge variant="secondary" className="ml-auto">
                              Active
                            </Badge>
                          ) : null}
                        </div>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
                {groupIndex < endpointGroups.length - 1 ? <CommandSeparator /> : null}
              </Fragment>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export default function RightPanel({
  onOpenChange,
}: {
  onOpenChange?: (open: boolean) => void;
}) {
  const videoProjectStore = useVideoProjectStore((s) => s);
  const {
    generateData,
    setGenerateData,
    resetGenerateData,
    endpointId,
    setEndpointId,
    selectedEndpointIds,
    setSelectedEndpointIds,
  } = videoProjectStore;

  const [tab, setTab] = useState<string>("generation");
  const [assetMediaType, setAssetMediaType] = useState("all");
  const projectId = useProjectId();
  const openGenerateDialog = useVideoProjectStore((s) => s.openGenerateDialog);
  const generateDialogOpen = useVideoProjectStore((s) => s.generateDialogOpen);
  const closeGenerateDialog = useVideoProjectStore(
    (s) => s.closeGenerateDialog,
  );
  const queryClient = useQueryClient();

  const handleOnOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      closeGenerateDialog();
      resetGenerateData();
      return;
    }
    onOpenChange?.(isOpen);
    openGenerateDialog();
  };

  const { data: project } = useProject(projectId);

  const { toast } = useToast();
  const enhance = useMutation({
    mutationFn: async () => {
      return enhancePrompt(generateData.prompt, {
        type: mediaType,
        project,
      });
    },
    onSuccess: (enhancedPrompt) => {
      setGenerateData({ prompt: enhancedPrompt });
    },
    onError: (error) => {
      console.warn("Failed to create suggestion", error);
      toast({
        title: "Failed to enhance prompt",
        description: "There was an unexpected error. Try again.",
      });
    },
  });

  const { data: mediaItems = [] } = useProjectMediaItems(projectId);
  const mediaType = useVideoProjectStore((s) => s.generateMediaType);
  const setMediaType = useVideoProjectStore((s) => s.setGenerateMediaType);
  const supportsBatchSelection = mediaType === "image" || mediaType === "video";
  const selectedModelIds = useMemo(
    () =>
      Array.from(
        new Set(
          (supportsBatchSelection ? selectedEndpointIds : [endpointId]).filter(
            (selectedId) => findEndpointById(selectedId)?.category === mediaType,
          ),
        ),
      ),
    [endpointId, mediaType, selectedEndpointIds, supportsBatchSelection],
  );
  const preparedSubmissions = useMemo(
    () =>
      selectedModelIds.map((selectedModelId) =>
        prepareEndpointSubmission({
          endpoint: findEndpointById(selectedModelId),
          mediaType,
          generateData,
          aspectRatio: project?.aspectRatio,
        }),
      ),
    [generateData, mediaType, project?.aspectRatio, selectedModelIds],
  );
  const adjustedModels = useMemo(
    () =>
      preparedSubmissions
        .filter(
          (preparedSubmission): preparedSubmission is { status: "ready"; job: PreparedEndpointJob } =>
            preparedSubmission.status === "ready" &&
            preparedSubmission.job.adjustments.length > 0,
        )
        .map((preparedSubmission) => preparedSubmission.job),
    [preparedSubmissions],
  );
  const skippedModels = useMemo(
    () =>
      preparedSubmissions
        .filter(
          (preparedSubmission): preparedSubmission is { status: "skipped"; job: PreparedEndpointSkip } =>
            preparedSubmission.status === "skipped",
        )
        .map((preparedSubmission) => preparedSubmission.job),
    [preparedSubmissions],
  );

  const endpoint = useMemo(
    () => findEndpointById(endpointId) ?? findEndpointById(selectedModelIds[0]),
    [endpointId, selectedModelIds],
  );
  const handleMediaTypeChange = (mediaType: string) => {
    const nextMediaType = mediaType as MediaType;

    setMediaType(nextMediaType);
    const nextEndpoint = AVAILABLE_ENDPOINTS.find(
      (endpoint) => endpoint.category === nextMediaType,
    );
    const nextEndpointId = nextEndpoint?.endpointId ?? AVAILABLE_ENDPOINTS[0].endpointId;

    resetGenerateData();
    setSelectedEndpointIds([nextEndpointId]);
    setEndpointId(nextEndpointId);

    if (nextMediaType === "music" || nextMediaType === "voiceover") {
      setGenerateData({ ...(nextEndpoint?.initialInput || {}) });
    }
  };
  const createJob = useJobCreator({
    projectId,
    mediaType,
  });

  const handleOnGenerate = async () => {
    if (selectedModelIds.length === 0) {
      toast({
        title: "Select at least one model",
        description: "Choose one or more models before generating.",
      });
      return;
    }

    const jobs = preparedSubmissions
      .filter((preparedJob) => preparedJob.status === "ready")
      .map((preparedJob) => preparedJob.job);
    const skippedJobs = preparedSubmissions
      .filter((preparedJob) => preparedJob.status === "skipped")
      .map((preparedJob) => preparedJob.job);

    try {
      const result = await createJob.mutateAsync({
        jobs,
        skippedJobs,
      });
      const details: string[] = [];

      if (result.adjusted.length > 0) {
        details.push(
          `${result.adjusted.length} model${result.adjusted.length === 1 ? " used" : "s used"} the closest supported settings.`,
        );
      }

      if (result.failed.length > 0) {
        details.push(
          `${result.failed.length} model${result.failed.length === 1 ? " could not" : "s could not"} be queued.`,
        );
      }

      toast({
        title:
          result.queued.length > 0
            ? `Queued ${result.queued.length} generation${result.queued.length === 1 ? "" : "s"}`
            : "No jobs were queued",
        description: details.join(" ") || undefined,
      });

      if (result.queued.length > 0) {
        handleOnOpenChange(false);
      }
    } catch (error) {
      console.warn("Failed to create job", error);
      toast({
        title: "Failed to generate media",
        description: "Please ensure you've set your FAL KEY in the settings.",
      });
    }
  };

  useEffect(() => {
    videoProjectStore.onGenerate = handleOnGenerate;
  }, [handleOnGenerate]);

  const handleSelectMedia = (media: MediaItem) => {
    const asset = endpoint?.inputAsset?.find((item) => {
      const assetType = getAssetType(item);

      if (
        assetType === "audio" &&
        (media.mediaType === "voiceover" || media.mediaType === "music")
      ) {
        return true;
      }
      return assetType === media.mediaType;
    });

    if (!asset) {
      setTab("generation");
      return;
    }

    setGenerateData({ [getAssetKey(asset)]: resolveMediaUrl(media) });
    setTab("generation");
  };

  const { startUpload, isUploading } = useUploadThing("fileUploader");

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    try {
      const uploadedFiles = await startUpload(Array.from(files));
      if (uploadedFiles) {
        await handleUploadComplete(uploadedFiles);
      }
    } catch (err) {
      console.warn(`ERROR! ${err}`);
      toast({
        title: "Failed to upload file",
        description: "Please try again",
      });
    }
  };

  const handleUploadComplete = async (
    files: ClientUploadedFileData<{
      uploadedBy: string;
    }>[],
  ) => {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const mediaType = file.type.split("/")[0];
      const outputType = mediaType === "audio" ? "music" : mediaType;

      const data: Omit<MediaItem, "id"> = {
        projectId,
        kind: "uploaded",
        createdAt: Date.now(),
        mediaType: outputType as MediaType,
        status: "completed",
        url: file.url,
      };

      setGenerateData({
        ...generateData,
        [assetKeyMap[outputType as keyof typeof assetKeyMap]]: file.url,
      });

      const mediaId = await db.media.create(data);
      const media = await db.media.find(mediaId as string);

      if (media && media.mediaType !== "image") {
        const mediaMetadata = await getMediaMetadata(media as MediaItem);

        await db.media
          .update(media.id, {
            ...media,
            metadata: mediaMetadata?.media || {},
          })
          .finally(() => {
            queryClient.invalidateQueries({
              queryKey: queryKeys.projectMediaItems(projectId),
            });
          });
      }
    }
  };

  return (
    <div
      className={cn(
        "flex flex-col border-l border-border w-[450px] z-50 transition-all duration-300 absolute top-0 h-full bg-background",
        generateDialogOpen ? "right-0" : "-right-[450px]",
      )}
    >
      <div className="flex-1 p-4 flex flex-col gap-4 border-b border-border h-full overflow-hidden relative">
        <div className="flex flex-row items-center justify-between">
          <h2 className="text-sm text-muted-foreground font-semibold flex-1">
            Generate Media
          </h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => handleOnOpenChange(false)}
            className="flex items-center gap-2"
          >
            <XIcon className="w-6 h-6" />
          </Button>
        </div>
        <div className="w-full flex flex-col">
          <div className="flex w-full gap-2">
            <Button
              variant="ghost"
              onClick={() => handleMediaTypeChange("image")}
              className={cn(
                mediaType === "image" && "bg-white/10",
                "h-14 flex flex-col justify-center w-1/4 rounded-md gap-2 items-center",
              )}
            >
              <ImageIcon className="w-4 h-4 opacity-50" />
              <span className="text-[10px]">Image</span>
            </Button>
            <Button
              variant="ghost"
              onClick={() => handleMediaTypeChange("video")}
              className={cn(
                mediaType === "video" && "bg-white/10",
                "h-14 flex flex-col justify-center w-1/4 rounded-md gap-2 items-center",
              )}
            >
              <VideoIcon className="w-4 h-4 opacity-50" />
              <span className="text-[10px]">Video</span>
            </Button>
            <Button
              variant="ghost"
              onClick={() => handleMediaTypeChange("voiceover")}
              className={cn(
                mediaType === "voiceover" && "bg-white/10",
                "h-14 flex flex-col justify-center w-1/4 rounded-md gap-2 items-center",
              )}
            >
              <MicIcon className="w-4 h-4 opacity-50" />
              <span className="text-[10px]">Voiceover</span>
            </Button>
            <Button
              variant="ghost"
              onClick={() => handleMediaTypeChange("music")}
              className={cn(
                mediaType === "music" && "bg-white/10",
                "h-14 flex flex-col justify-center w-1/4 rounded-md gap-2 items-center",
              )}
            >
              <MusicIcon className="w-4 h-4 opacity-50" />
              <span className="text-[10px]">Music</span>
            </Button>
          </div>
          <div className="flex flex-col gap-2 mt-2 justify-start font-medium text-base">
            <div className="text-muted-foreground">Using</div>
            <ModelEndpointPicker
              mediaType={mediaType}
              value={endpointId}
              values={selectedModelIds}
              onValueChange={(nextEndpointId) => {
                setEndpointId(nextEndpointId);

                if (mediaType === "music" || mediaType === "voiceover") {
                  resetGenerateData();
                  setGenerateData({
                    ...(findEndpointById(nextEndpointId)?.initialInput || {}),
                  });
                }
              }}
              onValuesChange={(nextEndpointIds) => {
                setSelectedEndpointIds(nextEndpointIds);

                if (
                  nextEndpointIds.length > 0 &&
                  !nextEndpointIds.includes(endpointId)
                ) {
                  setEndpointId(nextEndpointIds[nextEndpointIds.length - 1]);
                }
              }}
            />
          </div>
        </div>
        {supportsBatchSelection && selectedModelIds.length > 0 ? (
          <div className="rounded-lg border border-border bg-accent/20 p-3 text-xs text-muted-foreground">
            {adjustedModels.length === 0 && skippedModels.length === 0 ? (
              <p>All selected models can use the current settings.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {adjustedModels.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-foreground">
                      <Badge variant="secondary">Closest settings</Badge>
                      <span>
                        {adjustedModels.length} model{adjustedModels.length === 1 ? "" : "s"} will be adjusted before submit
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      {adjustedModels.map((model) => (
                        <div key={model.endpointId} className="rounded-md bg-background/70 px-2 py-1.5">
                          <span className="font-medium text-foreground">{model.endpointLabel}</span>
                          <span className="ml-2">{model.adjustments.join(", ")}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
                {skippedModels.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-foreground">
                      <Badge variant="outline">Will be skipped</Badge>
                      <span>
                        {skippedModels.length} model{skippedModels.length === 1 ? "" : "s"} cannot use the current inputs
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      {skippedModels.map((model) => (
                        <div key={model.endpointId} className="rounded-md bg-background/70 px-2 py-1.5">
                          <span className="font-medium text-foreground">{model.endpointLabel}</span>
                          <span className="ml-2">{model.reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        ) : null}
        <div className="flex flex-col gap-2 relative">
          {endpoint?.inputAsset?.map((asset, index) => (
            <div key={getAssetType(asset)} className="flex w-full">
              <div className="flex flex-col w-full" key={getAssetType(asset)}>
                <div className="flex justify-between">
                  <h4 className="capitalize text-muted-foreground mb-2">
                    {getAssetType(asset)} Reference
                  </h4>
                  {tab === `asset-${getAssetType(asset)}` && (
                    <Button
                      variant="ghost"
                      onClick={() => setTab("generation")}
                      size="sm"
                    >
                      <ArrowLeft /> Back
                    </Button>
                  )}
                </div>
                {(tab === "generation" ||
                  tab !== `asset-${getAssetType(asset)}`) && (
                  <>
                    {!generateData[getAssetKey(asset)] && (
                      <div className="flex flex-col gap-2 justify-between">
                        <Button
                          variant="ghost"
                          onClick={() => {
                            setTab(`asset-${getAssetType(asset)}`);
                            setAssetMediaType(getAssetType(asset) ?? "all");
                          }}
                          className="cursor-pointer min-h-[30px] flex flex-col items-center justify-center border border-dashed border-border rounded-md px-4"
                        >
                          <span className="text-muted-foreground text-xs text-center text-nowrap">
                            Select
                          </span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isUploading}
                          className="cursor-pointer min-h-[30px] flex flex-col items-center justify-center border border-dashed border-border rounded-md px-4"
                          asChild
                        >
                          <label htmlFor="assetUploadButton">
                            <Input
                              id="assetUploadButton"
                              type="file"
                              className="hidden"
                              onChange={handleFileUpload}
                              multiple={false}
                              disabled={isUploading}
                              accept="image/*,audio/*,video/*"
                            />
                            {isUploading ? (
                              <LoaderCircleIcon className="w-4 h-4 opacity-50 animate-spin" />
                            ) : (
                              <span className="text-muted-foreground text-xs text-center text-nowrap">
                                Upload
                              </span>
                            )}
                          </label>
                        </Button>
                      </div>
                    )}
                    {generateData[getAssetKey(asset)] && (
                      <div className="cursor-pointer overflow-hidden relative w-full flex flex-col items-center justify-center border border-dashed border-border rounded-md">
                        <WithTooltip tooltip="Remove media">
                          <button
                            type="button"
                            className="p-1 rounded hover:bg-black/50 absolute top-1 z-50 bg-black/80 right-1 group-hover:text-white"
                            onClick={() =>
                              setGenerateData({
                                [getAssetKey(asset)]: undefined,
                              })
                            }
                          >
                            <TrashIcon className="w-3 h-3 stroke-2" />
                          </button>
                        </WithTooltip>
                        {generateData[getAssetKey(asset)] && (
                          <SelectedAssetPreview
                            asset={asset}
                            data={generateData}
                          />
                        )}
                      </div>
                    )}
                  </>
                )}
                {tab === `asset-${getAssetType(asset)}` && (
                  <div className="flex items-center gap-2 flex-wrap overflow-y-auto max-h-80 divide-y divide-border">
                    {mediaItems
                      .filter((media) => {
                        if (assetMediaType === "all") return true;
                        if (
                          assetMediaType === "audio" &&
                          (media.mediaType === "voiceover" ||
                            media.mediaType === "music")
                        )
                          return true;
                        return media.mediaType === assetMediaType;
                      })
                      .map((job) => (
                        <MediaItemRow
                          draggable={false}
                          key={job.id}
                          data={job}
                          onOpen={handleSelectMedia}
                          className="cursor-pointer"
                        />
                      ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {endpoint?.prompt !== false && (
            <div className="relative bg-border rounded-lg pb-10 placeholder:text-base w-full  resize-none">
              <Textarea
                className="text-base shadow-none focus:!ring-0 placeholder:text-base w-full h-32 resize-none"
                placeholder="Imagine..."
                value={generateData.prompt}
                rows={3}
                onChange={(e) => setGenerateData({ prompt: e.target.value })}
              />
              <WithTooltip tooltip="Enhance your prompt with AI-powered suggestions.">
                <div className="absolute bottom-2 right-2">
                  <Button
                    variant="secondary"
                    disabled={enhance.isPending}
                    className="bg-purple-400/10 text-purple-400 text-xs rounded-full h-6 px-3"
                    onClick={() => enhance.mutate()}
                  >
                    {enhance.isPending ? (
                      <LoadingIcon />
                    ) : (
                      <WandSparklesIcon className="opacity-50" />
                    )}
                    Enhance Prompt
                  </Button>
                </div>
              </WithTooltip>
            </div>
          )}
        </div>
        {tab === "generation" && (
          <div className="flex flex-col gap-2 mb-2">
            {endpoint?.imageForFrame && (
              <VideoFrameSelector
                mediaItems={mediaItems}
                onChange={(
                  images: {
                    start_frame_num: number;
                    image_url: string | File;
                  }[],
                ) => setGenerateData({ images })}
              />
            )}
            {endpoint?.cameraControl && (
              <CameraMovement
                value={generateData.advanced_camera_control}
                onChange={(val) =>
                  setGenerateData({
                    advanced_camera_control: val
                      ? {
                          movement_value: val.value,
                          movement_type: val.movement,
                        }
                      : undefined,
                  })
                }
              />
            )}
            {mediaType === "music" && endpointId === "fal-ai/playht/tts/v3" && (
              <div className="flex-1 flex flex-row gap-2">
                {mediaType === "music" && (
                  <div className="flex flex-row items-center gap-1">
                    <Label>Duration</Label>
                    <Input
                      className="w-12 text-center tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      min={5}
                      max={30}
                      step={1}
                      type="number"
                      value={generateData.duration}
                      onChange={(e) =>
                        setGenerateData({
                          duration: Number.parseInt(e.target.value),
                        })
                      }
                    />
                    <span>s</span>
                  </div>
                )}
                {endpointId === "fal-ai/playht/tts/v3" && (
                  <VoiceSelector
                    value={generateData.voice}
                    onValueChange={(voice) => {
                      setGenerateData({ voice });
                    }}
                  />
                )}
              </div>
            )}
            <div className="flex flex-row gap-2">
              <Button
                className="w-full"
                disabled={
                  enhance.isPending ||
                  createJob.isPending ||
                  selectedModelIds.length === 0
                }
                onClick={handleOnGenerate}
              >
                Generate
              </Button>
            </div>
          </div>
        )}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background to-transparent via-background via-60% h-8 pointer-events-none" />
      </div>
    </div>
  );
}

const SelectedAssetPreview = ({
  data,
  asset,
}: {
  data: GenerateData;
  asset: InputAsset;
}) => {
  const assetType = getAssetType(asset);
  const assetKey = getAssetKey(asset);

  if (!data[assetKey]) return null;

  return (
    <>
      {assetType === "audio" && (
        <audio
          src={
            data[assetKey] && typeof data[assetKey] !== "string"
              ? URL.createObjectURL(data[assetKey])
              : data[assetKey] || ""
          }
          controls={true}
        />
      )}
      {assetType === "video" && (
        <video
          src={
            data[assetKey] && typeof data[assetKey] !== "string"
              ? URL.createObjectURL(data[assetKey])
              : data[assetKey] || ""
          }
          controls={false}
          style={{ pointerEvents: "none" }}
        />
      )}
      {assetType === "image" && (
        <img
          id="image-preview"
          src={
            data[assetKey] && typeof data[assetKey] !== "string"
              ? URL.createObjectURL(data[assetKey])
              : data[assetKey] || ""
          }
          alt="Media Preview"
        />
      )}
    </>
  );
};
