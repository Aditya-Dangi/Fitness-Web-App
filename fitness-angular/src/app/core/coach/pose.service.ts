import { Injectable } from '@angular/core';
import { Landmark } from './coach-exercises';

/** Pinned so a new release cannot change behaviour underneath the app. */
const LIBRARY = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export interface PoseResult {
  /** Image space, 0 to 1. */
  landmarks: Landmark[][];
  /** Metres, centred on the hips. */
  worldLandmarks: Landmark[][];
}

export interface PoseDetector {
  detectForVideo(video: HTMLVideoElement, timestampMs: number): PoseResult;
}

interface VisionLibrary {
  FilesetResolver: { forVisionTasks(path: string): Promise<unknown> };
  PoseLandmarker: {
    createFromOptions(files: unknown, options: Record<string, unknown>): Promise<PoseDetector>;
  };
}

/**
 * Loads Google's MediaPipe pose model on demand. Inference runs in the
 * browser: the library and model are downloaded, but video never leaves the
 * device.
 */
@Injectable({ providedIn: 'root' })
export class PoseService {
  private detector: Promise<PoseDetector> | null = null;

  load(): Promise<PoseDetector> {
    if (!this.detector) {
      this.detector = this.create().catch((error: unknown) => {
        this.detector = null;
        throw error;
      });
    }
    return this.detector;
  }

  private async create(): Promise<PoseDetector> {
    const url = `${LIBRARY}/vision_bundle.mjs`;
    const vision = (await import(/* webpackIgnore: true */ url)) as VisionLibrary;
    const files = await vision.FilesetResolver.forVisionTasks(`${LIBRARY}/wasm`);
    const start = (delegate: 'GPU' | 'CPU'): Promise<PoseDetector> =>
      vision.PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: 'VIDEO',
        numPoses: 1,
      });
    return start('GPU').catch(() => start('CPU'));
  }
}
