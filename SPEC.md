# Workstation preview

The current homepage pairs a profile with a project list. This preview tests whether visitors can start a dormant 3D computer from the highlighted key.

## Requirements

- REQ-PC-001. Keep an editable Blender scene. Export its case, keyboard, START key, curved glass and display to glTF. The key must move independently.
- REQ-PC-002. Render the model with [Three.js WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html). Start with a dark screen and one illuminated START key.
- REQ-PC-003. A click, tap or Enter powers the CRT on. Show the supplied portrait and allow shutdown. Keep the key usable after a resize.
- REQ-PC-004. Keep the page silent until START. Pair the key and CRT with quiet sounds. Fade the fan on shutdown. Let visitors mute the machine before or during use. Silence it in a hidden tab.
- REQ-PC-005. Center the CRT after boot and show a desktop over the portrait. Visitors can browse projects and writing, open the profile and shut down from the desktop.

## Scope and acceptance

The scene starts off on every visit. The existing homepage and project links stay available.

- [ ] Open the export in the browser. Activate START and see the portrait. Shut down and repeat.
- [ ] Reopen the Blender file and inspect the separate meshes.
- [ ] Check keyboard and touch input, desktop and phone framing, and the renderer backend.
- [ ] Check the browser audio through startup, idle, shutdown, mute and unmute. Enter on the sound control must leave power unchanged.
- [ ] Open and close each window with the mouse, keyboard or touch. Verify centered framing after resize and shutdown from the desktop.

## Decision

2026-12-18, provisional. Use a separate /workstation route to evaluate the model before replacing the homepage.
