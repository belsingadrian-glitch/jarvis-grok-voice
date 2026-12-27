// @ts-nocheck
/** Host settings and lamps. A payload is not a device change. */

import { atmosphere, rgbAdapter } from "./atmosphere.mjs";

export function previewProfile(profile) {
  return {
    id: profile?.id ?? "preview",
    tone: profile?.tone ?? "calm",
    humor: profile?.humor ?? "dry",
    brevity: profile?.brevity ?? "short",
    language: profile?.language ?? "en",
    applied: false,
  };
}

export function resetProfile() {
  return previewProfile({ id: "jarvis", tone: "calm", humor: "dry", brevity: "short", language: "en" });
}

export function focusPreset(id) {
  const scene = atmosphere(id === "relax" ? "relax" : "focus");
  return { id: scene.id, profile: previewProfile({ id: scene.id, tone: scene.style?.id ?? "calm" }), scene, applied: false };
}

export function applyProfile(profile, host) {
  if (typeof host?.settings?.set !== "function") return { ok: false, reason: "no-host", applied: false, profile: previewProfile(profile) };
  host.settings.set(profile);
  return { ok: true, applied: true, profile: { ...previewProfile(profile), applied: true } };
}

export function sendDevice(adapter, spec, host) {
  const payload = rgbAdapter(adapter, spec);
  if (!payload) return { ok: false, reason: "unknown", changed: false, payload: null };
  if (adapter === "wled" || adapter === "hue") {
    if (!spec?.deviceId || host?.device?.id !== spec.deviceId) return { ok: false, reason: "no-device", changed: false, payload };
    if (host?.consent !== true) return { ok: false, reason: "consent", changed: false, payload };
  }
  if (adapter === "openrgb" && host?.device?.connected !== true) return { ok: false, reason: "disconnected", changed: false, payload };
  if (typeof host?.send !== "function") return { ok: false, reason: "disconnected", changed: false, payload };
  const sent = host.send(payload) === true;
  return { ok: sent, reason: sent ? null : "disconnected", changed: sent, payload };
}

export function particlePrefs(sceneId, prefs = {}) {
  const scene = atmosphere(sceneId);
  const count = Number.isFinite(prefs.count) ? prefs.count : scene.particles.suggestedCount;
  return {
    ...scene.particles,
    suggestedCount: count,
    motion: prefs.reducedMotion ? "still" : scene.particles.motion,
  };
}

export function parseVibeCommand(text) {
  const raw = String(text ?? "").trim().toLowerCase();
  if (/^(?:focus|fokus)$/.test(raw)) return { type: "preset", id: "focus" };
  if (/^(?:relax|vila)$/.test(raw)) return { type: "preset", id: "relax" };
  if (/^(?:reset|återställ|aterstall)$/.test(raw)) return { type: "reset" };
  return null;
}
