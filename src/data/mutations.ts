import {
  fal,
  type PreparedEndpointJob,
  type PreparedEndpointSkip,
} from "@/lib/fal";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "./db";
import { queryKeys } from "./queries";
import type { VideoProject } from "./schema";

export const useProjectUpdater = (projectId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (project: Partial<VideoProject>) =>
      db.projects.update(projectId, project),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId) });
    },
  });
};

export const useProjectCreator = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (project: Omit<VideoProject, "id">) =>
      db.projects.create(project),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects });
    },
  });
};

type JobCreatorParams = {
  projectId: string;
  mediaType: "video" | "image" | "voiceover" | "music";
};

type CreateJobsInput = {
  jobs: PreparedEndpointJob[];
  skippedJobs?: PreparedEndpointSkip[];
};

type CreateJobsResult = {
  queued: PreparedEndpointJob[];
  adjusted: PreparedEndpointJob[];
  failed: {
    endpointId: string;
    endpointLabel: string;
    reason: string;
  }[];
};

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  return "Unexpected error";
}

export const useJobCreator = ({
  projectId,
  mediaType,
}: JobCreatorParams) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      jobs,
      skippedJobs = [],
    }: CreateJobsInput): Promise<CreateJobsResult> => {
      const totalJobs = jobs.length + skippedJobs.length;
      const batchId = totalJobs > 1 ? crypto.randomUUID() : undefined;
      const createdAt = Date.now();
      const queued: PreparedEndpointJob[] = [];
      const adjusted: PreparedEndpointJob[] = [];
      const failed: CreateJobsResult["failed"] = [];

      const records = skippedJobs.map((job) => {
        failed.push({
          endpointId: job.endpointId,
          endpointLabel: job.endpointLabel,
          reason: job.reason,
        });

        return db.media.create({
          projectId,
          createdAt,
          mediaType,
          kind: "generated",
          batchId,
          endpointId: job.endpointId,
          status: "failed",
          input: job.input,
          metadata: {
            adjustments: job.adjustments,
            errorMessage: job.reason,
          },
        });
      });

      const results = await Promise.allSettled(
        jobs.map((job) => fal.queue.submit(job.endpointId, { input: job.input })),
      );

      results.forEach((result, index) => {
        const job = jobs[index];

        if (result.status === "fulfilled") {
          queued.push(job);

          if (job.adjustments.length > 0) {
            adjusted.push(job);
          }

          records.push(
            db.media.create({
              projectId,
              createdAt,
              mediaType,
              kind: "generated",
              batchId,
              endpointId: job.endpointId,
              requestId: result.value.request_id,
              status: "pending",
              input: job.input,
              metadata:
                job.adjustments.length > 0
                  ? {
                      adjustments: job.adjustments,
                    }
                  : undefined,
            }),
          );

          return;
        }

        const reason = getErrorMessage(result.reason);
        failed.push({
          endpointId: job.endpointId,
          endpointLabel: job.endpointLabel,
          reason,
        });
        records.push(
          db.media.create({
            projectId,
            createdAt,
            mediaType,
            kind: "generated",
            batchId,
            endpointId: job.endpointId,
            status: "failed",
            input: job.input,
            metadata: {
              adjustments: job.adjustments,
              errorMessage: reason,
            },
          }),
        );
      });

      await Promise.all(records);

      return {
        queued,
        adjusted,
        failed,
      };
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.projectMediaItems(projectId),
      });
    },
  });
};
