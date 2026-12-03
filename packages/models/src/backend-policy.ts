export const BACKEND_MODALITIES = ['llm', 'image', 'video', 'stt', 'tts', 'grounding', 'decision', 'embeddings'] as const;
export type BackendModality = (typeof BACKEND_MODALITIES)[number];
/** Where a modality runs, as people see it, after Fastest settings chose for this device. */
export interface ModalityPlacement {
  modality: BackendModality;
  place: 'npu' | 'gpu' | 'cpu';
  /** The host's engine (llama.cpp, sd.cpp, ONNX Runtime, ...). */
  engine: string;
  /** Why this place, when it is not the fastest one on paper (a fault, a documented exception). */
  reason?: string;
}
export type BackendPreference = 'auto' | 'cuda' | 'vulkan' | 'metal' | 'webgpu' | 'directml' | 'cpu';
export type BackendPreferences = Record<BackendModality, BackendPreference>;
/** What an engine folder was built for. */
export type NativeBackend = 'cuda' | 'vulkan' | 'metal' | 'cpu';
export type OnnxDevice = 'cuda' | 'dml' | 'webgpu' | 'coreml' | 'cpu';
export type BackendReasonCode =
  | 'needs-pack'
  | 'driver-too-old'
  | 'no-device'
  | 'not-installed'
  | 'failed-this-session'
  | 'not-verified';
export interface BackendReason {
  code: BackendReasonCode;
  have?: string;
  need?: string;
}
export interface EngineCandidate {
  id: string;
  backend: NativeBackend;
  usable: boolean;
  reason?: BackendReason;
}
export interface BackendFacts {
  platform: string;
  arch: string;
  engines: Partial<Record<BackendModality, EngineCandidate[]>>;
  nvidiaDriver: string | null;
  pack: { offered: boolean; installed: boolean };
  onnxCuda: { usable: boolean; reason?: BackendReason };
  demoted: Partial<Record<BackendModality, NativeBackend[]>>;
}
export interface BackendStep {
  engine: string;
  backend: NativeBackend | OnnxDevice;
  cpuOnly: boolean;
  reason?: BackendReason;
}
export interface BackendChoice {
  value: BackendPreference;
  available: boolean;
  reason?: BackendReason;
}
export const NVIDIA_DRIVER_FLOORS: {
  cuda12: Record<'win32' | 'linux', string>;
  cuda13: Record<'win32' | 'linux', string>;
} = {
  cuda12: { win32: '528.33', linux: '525.60.13' },
  cuda13: { win32: '580.00', linux: '580.00' }
};
export function compareDriverVersions(a: string, b: string): number {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference) {
      return Math.sign(difference);
    }
  }
  return 0;
}
export function nvidiaDriverMeets(version: string | null, floor: string): boolean {
  return version !== null && compareDriverVersions(version, floor) >= 0;
}
const isOnnx = (modality: BackendModality): boolean => modality === 'tts' || modality === 'embeddings';
export function backendChoicesFor(modality: BackendModality, facts: BackendFacts): BackendChoice[] {
  if (isOnnx(modality)) {
    const values: BackendPreference[] = facts.platform === 'darwin'
      ? modality === 'embeddings'
        ? ['auto', 'webgpu', 'cpu']
        : ['auto', 'metal', 'webgpu', 'cpu']
      : facts.platform === 'win32'
        ? ['auto', 'cuda', 'directml', 'webgpu', 'cpu']
        : ['auto', 'cuda', 'webgpu', 'cpu'];
    return values.map(value => value === 'cuda'
      ? { value, available: facts.onnxCuda.usable, reason: facts.onnxCuda.reason }
      : { value, available: true });
  }
  const engines = facts.engines[modality] ?? [];
  const choices: BackendChoice[] = [{ value: 'auto', available: engines.length > 0 }];
  for (const backend of ['cuda', 'vulkan', 'metal'] as const) {
    const candidates = engines.filter(engine => engine.backend === backend);
    const floor = NVIDIA_DRIVER_FLOORS.cuda12[facts.platform as 'win32' | 'linux'];
    const oldDriver = backend === 'cuda' && facts.nvidiaDriver && floor
      && !nvidiaDriverMeets(facts.nvidiaDriver, floor);
    const needsPack = backend === 'cuda' && facts.nvidiaDriver && facts.pack.offered && !facts.pack.installed;
    if (!candidates.length && !oldDriver && !needsPack) {
      continue;
    }
    let reason: BackendReason | undefined;
    if (oldDriver) {
      reason = { code: 'driver-too-old', have: facts.nvidiaDriver!, need: floor };
    } else if (facts.demoted[modality]?.includes(backend)) {
      reason = { code: 'failed-this-session' };
    } else if (candidates.length) {
      if (!candidates.some(engine => engine.usable)) {
        reason = candidates[0].reason ?? { code: 'no-device' };
      }
    } else if (needsPack) {
      reason = { code: 'needs-pack' };
    } else {
      continue;
    }
    choices.push({ value: backend, available: !reason, ...(reason ? { reason } : {}) });
  }
  choices.push({ value: 'cpu', available: engines.length > 0 });
  return choices;
}
export function backendLadder(
  modality: BackendModality,
  preference: BackendPreference,
  facts: BackendFacts
): BackendStep[] {
  /**
   * Search embeddings on macOS never use Core ML: it ran MiniLM at about 450 ms a passage against
   * 50 ms on the CPU (measured 2026-10-15), and the multilingual embedder on Core ML ended the app
   * mid-batch. WebGPU only when chosen: a second process running the embedder on WebGPU caused a
   * GPU page fault that wedged the chat engine ("Compute error") and froze the Mac. On the CPU a
   * query vector costs about 60-90 ms and the GPU stays free for chat.
   */
  if (isOnnx(modality)) {
    let devices: OnnxDevice[] = facts.platform === 'darwin'
      ? modality === 'embeddings'
        ? ['cpu']
        : ['coreml', 'cpu']
      : facts.platform === 'win32'
        ? [...(facts.onnxCuda.usable ? ['cuda' as const] : []), 'dml', 'webgpu', 'cpu']
        : [...(facts.onnxCuda.usable ? ['cuda' as const] : []), 'cpu'];
    const device = preference === 'metal'
      ? 'coreml'
      : preference === 'directml' ? 'dml' : preference;
    if (preference === 'cpu') {
      devices = ['cpu'];
    } else if (preference === 'webgpu' && facts.platform !== 'win32') {
      devices = ['webgpu', 'cpu'];
    } else if (
      preference !== 'auto'
      && backendChoicesFor(modality, facts).some(choice => choice.value === preference && choice.available)
    ) {
      devices = [device as OnnxDevice, ...devices.filter(value => value !== device)];
    }
    return devices.map(engine => ({ engine, backend: engine, cpuOnly: engine === 'cpu' }));
  }
  const engines = facts.engines[modality] ?? [];
  const cpu = engines.find(engine => engine.backend === 'cpu') ?? engines[0];
  if (!cpu) {
    return [];
  }
  const cpuStep: BackendStep = { engine: cpu.id, backend: cpu.backend, cpuOnly: true };
  if (preference === 'cpu') {
    return [cpuStep];
  }
  const rank = (engine: EngineCandidate): number =>
    engine.backend === preference ? -1 : engine.backend === 'cuda' ? 0 : 1;
  const accelerated = engines.filter(engine =>
    engine.backend !== 'cpu' && engine.usable && !facts.demoted[modality]?.includes(engine.backend))
    .sort((a, b) => rank(a) - rank(b));
  return [...accelerated.map(engine => ({ engine: engine.id, backend: engine.backend, cpuOnly: false })), cpuStep];
}
export function backendReasonText(reason: BackendReason): string {
  switch (reason.code) {
    case 'needs-pack':
      return 'Needs the NVIDIA speed-up download';
    case 'driver-too-old':
      return `Needs NVIDIA driver ${reason.need} or newer (you have ${reason.have})`;
    case 'no-device':
      return 'No usable GPU found';
    case 'not-installed':
      return 'Not installed';
    case 'failed-this-session':
      return 'Stopped responding this session';
    case 'not-verified':
      return 'Not yet tested on this computer';
  }
}
export function normalizeBackendPreference(_modality: BackendModality, value: unknown): BackendPreference {
  return ['auto', 'cuda', 'vulkan', 'metal', 'webgpu', 'directml', 'cpu'].includes(value as string)
    ? value as BackendPreference
    : 'auto';
}
