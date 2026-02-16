// Trigger.dev - Video Generation Task
import { task } from "@trigger.dev/sdk";
import { supabase } from "./utils/supabase";

// Video generation task
export const videoGenerationTask = task({
  id: "video-generation",
  run: async (payload: {
    taskId: string;
    userId: string;
    taskType: string;
    model: string;
    inputParams: Record<string, any>;
  }) => {
    const { taskId, userId, taskType, model, inputParams } = payload;

    console.log(`Starting video generation task: ${taskId}`);

    // Update task status to processing
    await supabase.from("video_tasks").update({
      status: "processing",
      started_at: new Date().toISOString(),
      progress: 0,
    }).eq("id", taskId);

    try {
      // Call AI model API (mock implementation)
      const result = await callAIModel(model, inputParams);

      // Update task with results
      await supabase.from("video_tasks").update({
        status: "completed",
        progress: 100,
        output_urls: result.outputUrls,
        thumbnail_urls: result.thumbnailUrls,
        completed_at: new Date().toISOString(),
      }).eq("id", taskId);

      return { success: true, outputUrls: result.outputUrls };
    } catch (error: any) {
      // Update task with error
      await supabase.from("video_tasks").update({
        status: "failed",
        error_message: error.message,
        completed_at: new Date().toISOString(),
      }).eq("id", taskId);

      throw error;
    }
  },
});

// Mock AI model call
async function callAIModel(
  model: string,
  inputParams: Record<string, any>
): Promise<{ outputUrls: string[]; thumbnailUrls: string[] }> {
  // Simulate API call delay
  await new Promise((resolve) => setTimeout(resolve, 10000));

  // Mock response based on model
  const quantity = inputParams.quantity || 1;
  const outputUrls: string[] = [];
  const thumbnailUrls: string[] = [];

  for (let i = 0; i < quantity; i++) {
    outputUrls.push(
      `https://storage.TKCreator.ai/output/${model}/${Date.now()}_${i}.mp4`
    );
    thumbnailUrls.push(
      `https://storage.TKCreator.ai/thumbnails/${model}/${Date.now()}_${i}.jpg`
    );
  }

  return { outputUrls, thumbnailUrls };
}

// Image generation task
export const imageGenerationTask = task({
  id: "image-generation",
  run: async (payload: {
    taskId: string;
    userId: string;
    model: string;
    inputParams: Record<string, any>;
  }) => {
    const { taskId, userId, model, inputParams } = payload;

    console.log(`Starting image generation task: ${taskId}`);

    // Update task status
    await supabase.from("video_tasks").update({
      status: "processing",
      started_at: new Date().toISOString(),
      progress: 0,
    }).eq("id", taskId);

    try {
      // Mock image generation
      const quantity = inputParams.quantity || 1;
      const outputUrls: string[] = [];

      for (let i = 0; i < quantity; i++) {
        // Simulate processing
        await new Promise((resolve) => setTimeout(resolve, 2000));

        // Update progress
        const progress = Math.round(((i + 1) / quantity) * 100);
        await supabase.from("video_tasks").update({
          progress,
        }).eq("id", taskId);

        outputUrls.push(
          `https://storage.TKCreator.ai/output/${model}/${Date.now()}_${i}.png`
        );
      }

      // Complete task
      await supabase.from("video_tasks").update({
        status: "completed",
        progress: 100,
        output_urls: outputUrls,
        completed_at: new Date().toISOString(),
      }).eq("id", taskId);

      return { success: true, outputUrls };
    } catch (error: any) {
      await supabase.from("video_tasks").update({
        status: "failed",
        error_message: error.message,
        completed_at: new Date().toISOString(),
      }).eq("id", taskId);

      throw error;
    }
  },
});
