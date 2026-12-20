/** PharmaVault Model slots. Names stay on this side of the API; the browser never sees a provider. */

export type Slot = "model1" | "model2" | "model3";

export type ModelConfig = {
  slot: Slot;
  /** Origin plus path, without a trailing slash and without /chat/completions. */
  baseUrl: string;
  apiKey: string;
  model: string;
  /** USD per 1M tokens, when the owner set a price. Null skips the cost cap for this model. */
  inputUsdPerMtok: number | null;
  outputUsdPerMtok: number | null;
};

export type EmbedConfig = { baseUrl: string; apiKey: string; model: string };

export type PublicAiStatus = {
  configured: boolean;
  requireAccount: boolean;
  models: Record<Slot, boolean>;
  embeddings: boolean;
};

export type AiLimits = {
  dailyRequests: number;
  dailyTokens: number;
  /** Micro-dollars (USD × 1e6). Zero disables the money cap. */
  dailyUsdMicro: number;
  rpm: number;
  requireAccount: boolean;
};

export type ChatRole = "user" | "assistant";

export type HistoryMessage = { role: ChatRole; content: string };

export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "file"; file: { filename: string; file_data: string } };

export type OutboundMessage = { role: "system" | ChatRole; content: string | ContentPart[] };

export type AttachmentMime =
  | "application/pdf"
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "image/gif"
  | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  | "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  | "text/csv";

export type Attachment = { name: string; mime: AttachmentMime; bytes: Uint8Array };

/** A file the answer offers for download: Word or Excel, built on the server. */
export type AnswerFile = { name: string; mime: string; data: string };

export type SourceHit = { title: string; href: string; kind: string; n: number };

/** A formula the chat may show and download. Numbers are already formatted; the browser does not recalculate them. */
export type FormulaCard = {
  source: "engine" | "template";
  sourceNote: string;
  disclaimer: string;
  inputs: { label: string; value: string }[];
  columns: string[];
  rows: string[][];
  /** Plain restatement kept in later turns so a follow-up does not lose the figures. */
  brief: string;
  html: string;
  csv: string;
};
