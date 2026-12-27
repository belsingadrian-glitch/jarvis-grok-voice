// @ts-nocheck
/** Playlist state. Audio bytes stay in the browser. No bundled commercial tracks. */

export function emptyPlayer() {
  return {
    tracks: [],
    index: 0,
    playing: false,
    shuffle: false,
    repeat: "off",
    volumes: { music: 0.7, commentary: 0.8, effects: 0.55 },
    ducked: false,
  };
}

export function addTrack(player, track) {
  const base = player ?? emptyPlayer();
  if (!track?.name) return base;
  const row = { id: track.id || `${track.name}-${base.tracks.length + 1}`, name: track.name, duration: track.duration ?? 0 };
  return { ...base, tracks: [...base.tracks, row] };
}

export function removeTrack(player, id) {
  const tracks = player.tracks.filter((track) => track.id !== id);
  return { ...player, tracks, index: Math.min(player.index, Math.max(0, tracks.length - 1)), playing: tracks.length ? player.playing : false };
}

export function setPlaying(player, playing) {
  if (!player.tracks.length) return { ...player, playing: false };
  return { ...player, playing };
}

export function setRepeat(player, repeat) {
  return { ...player, repeat: repeat === "one" || repeat === "all" ? repeat : "off" };
}

export function setShuffle(player, shuffle) {
  return { ...player, shuffle: Boolean(shuffle) };
}

export function setVolume(player, channel, value) {
  const volume = Math.max(0, Math.min(1, Number(value) || 0));
  if (!["music", "commentary", "effects"].includes(channel)) return player;
  return { ...player, volumes: { ...player.volumes, [channel]: volume } };
}

export function duck(player, on) {
  return { ...player, ducked: Boolean(on) };
}

export function musicGain(player) {
  const base = player?.volumes?.music ?? 0;
  return player?.ducked ? Math.round(base * 0.25 * 100) / 100 : base;
}

export function nextTrack(player, rand = Math.random) {
  if (!player.tracks.length) return player;
  if (player.repeat === "one") return { ...player, playing: true };
  if (player.shuffle) {
    if (player.tracks.length === 1) return { ...player, playing: player.repeat !== "off" };
    let index = player.index;
    let guard = 0;
    while (index === player.index && guard < 6) {
      index = Math.floor(rand() * player.tracks.length);
      guard += 1;
    }
    return { ...player, index, playing: true };
  }
  const index = player.index + 1;
  if (index >= player.tracks.length) {
    if (player.repeat === "all") return { ...player, index: 0, playing: true };
    return { ...player, index: player.tracks.length - 1, playing: false };
  }
  return { ...player, index, playing: true };
}

export function prevTrack(player) {
  if (!player.tracks.length) return player;
  const index = player.index === 0 ? 0 : player.index - 1;
  return { ...player, index, playing: true };
}

export function currentTrack(player) {
  return player.tracks[player.index] ?? null;
}
