# Changes

Run: `npm ci`, then `npm run dev`.

- Speed ramps 8.5 to 12.5 m/s; exhausted pace is 75%. Tune in `src/speeds.js`.
- Faster jump arc, 0.16 s lane change, input buffer, mid-air fast drop, 120 Hz steps.
- Collisions checked for the whole overlap; slide protects throughout.
- Blocked-lane feedback, TC offset to the side, speed-based FOV, loading gate.
- Bloom and SMAA on wide screens, distant skyline.
- Textures resized and compressed, props simplified, unused assets removed, shared arch geometry.
- Four tests updated for the new speed values.

Not done: instancing/LODs, KTX2, ambient occlusion, new obstacle patterns, roof weathering,
splitting `main.js`, animation-file stripping, league hardening.
