// lib/openai.ts
// OpenAI クライアントの遅延初期化。
// モジュール読み込み時には生成しない（OPENAI_API_KEY が無い状態でもビルドを通すため）。
// API ハンドラの中で getOpenAI() を呼ぶこと。
import OpenAI from "openai";

export class OpenAIConfigError extends Error {
  constructor() {
    super("OPENAI_API_KEY is not configured");
    this.name = "OpenAIConfigError";
  }
}

let cached: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  if (cached) return cached;
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new OpenAIConfigError();
  cached = new OpenAI({ apiKey });
  return cached;
}

/** 設定不足時に API ルートが返す共通メッセージ（秘密情報は含めない） */
export const OPENAI_CONFIG_ERROR_MESSAGE =
  "AI機能の設定が不足しています。管理者に連絡してください。";
