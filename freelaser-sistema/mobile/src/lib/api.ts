import Constants from "expo-constants";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

// Endereço do site. Defina EXPO_PUBLIC_API_URL (ex.: http://192.168.1.5:3000).
// Sem ela: no navegador usa localhost; no celular, o IP do computador que roda o Expo.
function guessBaseUrl(): string {
  const env = process.env.EXPO_PUBLIC_API_URL;
  if (env) return env.replace(/\/$/, "");
  if (Platform.OS === "web") return "http://localhost:3000";
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return host ? `http://${host}:3000` : "http://localhost:3000";
}

export const DEFAULT_URL = guessBaseUrl();
// Endereço em uso. Pode ser trocado dentro do app (tela de login → "Servidor"), sem gerar outro APK.
export let BASE_URL = DEFAULT_URL;
const TOKEN_KEY = "fl_token";
const SERVER_KEY = "fl_server";

// Token guardado no armazenamento seguro do aparelho (Keychain/Keystore). Na web, localStorage.
export const tokenStore = {
  async get(): Promise<string | null> {
    if (Platform.OS === "web") return globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  async set(v: string) {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(TOKEN_KEY, v);
    else await SecureStore.setItemAsync(TOKEN_KEY, v);
  },
  async clear() {
    if (Platform.OS === "web") globalThis.localStorage?.removeItem(TOKEN_KEY);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  },
};

/** Preferências pequenas do aparelho (ex.: checklist pós-laser). */
export const kv = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === "web") return globalThis.localStorage?.getItem(key) ?? null;
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, v: string) {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(key, v);
    else await SecureStore.setItemAsync(key, v);
  },
  async del(key: string) {
    if (Platform.OS === "web") globalThis.localStorage?.removeItem(key);
    else await SecureStore.deleteItemAsync(key);
  },
};

/** Carrega o endereço salvo no aparelho (chamado ao abrir o app). */
export async function loadServerUrl() {
  const saved = await kv.get(SERVER_KEY).catch(() => null);
  if (saved) BASE_URL = saved;
}

/** Troca o endereço do servidor; vazio volta ao padrão do APK. */
export async function setServerUrl(url: string) {
  const v = url.trim().replace(/\/$/, "");
  BASE_URL = v ? (/^https?:\/\//.test(v) ? v : `http://${v}`) : DEFAULT_URL;
  if (v) await kv.set(SERVER_KEY, BASE_URL);
  else await kv.del(SERVER_KEY);
  return BASE_URL;
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => (onUnauthorized = fn);

export async function api<T = unknown>(path: string, opts: { method?: "GET" | "POST" | "PUT"; body?: unknown } = {}): Promise<T> {
  const token = await tokenStore.get();
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/api/mobile/${path}`, {
      method: opts.method ?? "GET",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, `Sem conexão com o servidor (${BASE_URL}). Confira a internet.`);
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string> };
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.();
    throw new ApiError(res.status, data.error ?? "Erro inesperado.", data.fields);
  }
  return data as T;
}

export const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const fmtDateTime = (d: string | Date) => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Bahia", dateStyle: "short", timeStyle: "short" });
export const fmtDate = (d: string | Date) => new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Bahia" });
/** Imagens do site: caminhos relativos ("/img/...") viram endereço completo. */
export const imgUrl = (p: string | null | undefined) => (!p ? null : /^https?:/.test(p) ? p : `${BASE_URL}${p}`);
