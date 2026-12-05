export type ThreatLevel = 'HIGH_RISK' | 'CAUTION' | 'LIKELY_SAFE';

export interface PsychologicalHook {
  tactic: string;
  explanation: string;
  exactQuote: string;
}

export interface RealityCheckItem {
  claim: string;
  legalReality: string;
}

export interface AnalysisResult {
  threatLevel: ThreatLevel;
  verdict: string;
  scamType: string;
  psychologicalHooks: PsychologicalHook[];
  realityCheck: RealityCheckItem[];
  actionScript: string[];
  emergencyChecklist: string[];
}

export interface DemoScenario {
  id: string;
  shortLabel: string;
  category: string;
  transcript: string;
}

export interface UploadedImage {
  name: string;
  mimeType: string;
  data: string; // base64 without data URL prefix
  previewUrl: string;
  sizeBytes: number;
  source?: 'upload' | 'live-capture' | 'demo-frame';
  capturedAtDisplay?: string;
}

export type PrimaryMode = 'live-call' | 'message-notice';
export type LiveCallSubType = 'video' | 'voice';
export type WizardStep = 1 | 2 | 3;

export interface LoggedCallerEntry {
  id: string;
  phoneNumber: string;
  loggedAtIso: string;
  loggedAtDisplay: string;
  callKind: LiveCallSubType;
}
