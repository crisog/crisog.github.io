# Personal website

Visitors explore projects, writing and the profile inside a 3D computer.

## Requirements

- REQ-PC-001. Keep an editable Blender scene. Export its case, keyboard, START key, curved glass and display to glTF. The key must move independently.
- REQ-PC-002. Render the model with [Three.js WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html). Start with a dark screen and one illuminated START key.
- REQ-PC-003. A click, tap or Enter powers the CRT on. Show the supplied portrait and allow shutdown. Keep the key usable after a resize.
- REQ-PC-004. Always play the key and CRT cues on power on and shutdown. Start with “Background noise” off. When enabled, play the room and weather even before startup and after shutdown. Fade only the computer hum on shutdown. Silence all audio in hidden tabs and articles.
- REQ-PC-005. Center the CRT after boot and show a desktop over the portrait. Visitors can browse projects and writing, open the profile and shut down from the desktop.
- REQ-PC-006. Serve the computer at /. Leave the desktop title area blank. Retire the separate preview page.
- REQ-PC-007. Keep navigation inside the CRT across projects, the writing index, About and the résumé. Preserve direct URLs, browser history, the powered scene and the sound setting during navigation. Show project details before external destinations.
- REQ-PC-008. From Writing, move the camera through the CRT into a full-page article. Back and Escape return to Writing. Skip the movement for reduced motion and direct article visits. Keep the power and sound settings across transitions.
- REQ-PC-009. Render articles immediately, independent of the model. Use 18–20px warm text, amber headings and links, and a column of about 70 characters. Give code and figures extra room. Keep scanlines off the text.
- REQ-PC-010. Disable sound and hide the control in articles, including when following a link to another post. Restore the previous preference on return to the computer.
- REQ-PC-011. Generate a static Markdown representation for each public page by appending .md to the path without the trailing slash. Provide /index.md for the homepage. Use only published content. Preserve examples, diagrams, images and links.
- REQ-PC-012. Use a black sphere favicon with white brushstrokes from the profile picture and the browser title `crisog` across the site. Align the date (`YYYY-MM-DD`) to the left of the desktop menu bar. Keep the 12-hour clock with AM and PM on the right beside the power button. Both use Atlantic Standard Time (UTC−4) throughout the year, regardless of visitor location.
- REQ-PC-013. Light the desk, wall, computer and reflected window using the same AST time as the clock. Blend morning sun, neutral midday light, golden hour and cool night continuously without reloading. Keep START visible, the display legible and articles independent of the room.
- REQ-PC-014. Use “You can call me Cris :)” as the About heading in HTML and Markdown.
- REQ-PC-015. The top key in the right column and X reveal a hidden X-ray. An amber scan reveals the internals progressively across the front and around the right side of the case. Inspect with the pointer or touch. The same key or Escape returns to the prior view.
- REQ-PC-016. START works during inspection. The tube heater warms and fades with power. Keep the phosphor faint so the internal components remain visible. Opening a project boosts the animated bus traces. Preserve optional background audio, article silence and reduced motion. Load internal geometry only on demand.
- REQ-PC-017. Keep the design unbranded. Base the cutaway on the [1981 universal board](https://www.zimmers.net/anonftp/pub/cbm/schematics/computers/pet/univ/8032080-7.gif) and [12-inch display circuit](https://www.zimmers.net/anonftp/pub/cbm/schematics/computers/pet/univ/display_321448.pdf). Show dual-inline chips, two banks of eight DRAMs, passive cooling, a transformer and a single-gun CRT. The traces illustrate bus activity.
- REQ-PC-018. Keep the case shadow on the desk and wall throughout the scan, at full reveal and on return.
- REQ-PC-019. Use [Open-Meteo](https://open-meteo.com/en/docs) current conditions at 18.4861, −69.9312 for everyone. Let clouds, humidity and temperature shape the room lighting and wind and rain affect the reflected window and opt-in ambience. Preserve AST daylight and fall back to it when the request fails. Refresh at 15-minute intervals on visible computer pages. Keep startup independent of the weather service. Respect reduced motion and article silence.
- REQ-PC-020. Show the current temperature only on the wall thermometer. Align the liquid with calibrated Celsius and Fahrenheit scales. Leave the column empty if the weather service is unavailable. Keep the lower-left corner clear and show the weather data credit and licence through the thermometer and in the README. Hide the credit after three seconds. Omit the city name from the display and leave the credit out of About and its Markdown version.
- REQ-PC-021. Keep rain on the exterior window, visible only in its reflection. During storms, vary the timing and sound of distant thunder. Let a soft light pulse precede the rumble and skip the pulse for reduced motion. Muting, leaving for an article or clearing weather cancels pending thunder.
- REQ-PC-022. Show the monochrome favicon sphere during initial load. Use an inline still while its silent loop loads and never wait for playback. Keep it still for reduced motion. A direct article skips the scene. Preload the computer on scene pages and defer homepage fonts until needed.
- REQ-PC-023. The left wall window and its blinds cast the sunlight pattern. Use the camera and curved glass to reflect that same opening, including rain and storm light. Moving the camera changes which part is visible. Keep the window out of direct view during inspection, including on wide screens.
- REQ-PC-024. Keep the exterior intact while the first on-demand X-ray loads and prepares. Start the scan only when ready. Preserve the full sweep across slow frames, and skip it when reduced motion is enabled.
- REQ-PC-025. Limit the X-ray orbit and allow wheel zoom for close inspection. Keep browser zoom and scrolling outside X-ray intact. Reset magnification when leaving inspection. Support reduced motion.
- REQ-PC-026. Model a glass sphere on the desk to the right of the computer in Blender. Clicking or tapping it stirs the same liquid motion as the loader, then restores the favicon pattern. Keep it still with reduced motion. In portrait, frame START closer and defer the desk sphere until the viewport is wide enough.
- REQ-PC-027. Ease the camera between the desktop and open windows in both directions. Keep content aligned with the CRT and allow reversal mid-zoom. Respect reduced motion and load direct links at their destination framing. Keep the separate article transition.

## Scope and acceptance

A fresh visit to / starts powered off. A direct content link opens silently. Articles use the whole viewport. External sites and mail handlers open outside the computer.

- [ ] Open the export in the browser. Activate START and see the portrait. Shut down and repeat.
- [ ] Reopen the Blender file and inspect the separate meshes.
- [ ] Check keyboard and touch input, desktop and phone framing, and the renderer backend.
- [ ] Check key, startup and shutdown audio with the hum off and on. Confirm silent idle by default and after reload. Enter on the background control must leave power unchanged.
- [ ] Open and close each window with the mouse, keyboard or touch. Verify centered framing after resize and shutdown from the desktop.
- [ ] Open a project, follow an article series, return through browser history and read the résumé. Verify the same canvas throughout.
- [ ] Check that direct links and the site navigation work if the renderer cannot load.
- [ ] Enter and exit a post using the keyboard, pointer and browser history. Check the camera in both directions and with reduced motion.
- [ ] Open direct links and heading links. Read text, code, diagrams and tables on desktop and phone widths without page-wide horizontal scrolling.
- [ ] Measure silence in posts and check the return trip from both hum settings.
- [ ] Request each Markdown file over HTTP and verify content, code samples and links. Check that draft and unknown URLs return 404.
- [ ] Check the icon at tab sizes and verify the desktop date and clock in different browser time zones, including noon, midnight and the year boundary.
- [ ] Advance the same browser session through the four lighting conditions and midnight. Check power controls, reduced motion, time zones, the reader and sound.
- [ ] Check the tab title and favicon on all pages and the greeting in both About formats.
- [ ] Discover the service key, inspect the powered and unpowered hardware, test activity and power, return and navigate on desktop and mobile.
- [ ] At 8 AM AST, toggle X twice. Hold each view past a clock tick and check the stripes of sunlight around the case.
- [ ] Compare clear skies, overcast, drizzle and storms at the same hour. Check the outdoor sound switch, article silence, slow or failed weather requests and reduced motion.
- [ ] Enable background noise before START and listen through startup and shutdown. Check rain against the wall and reflected window, storm timing, reduced motion, and silence after muting during a storm.
- [ ] On a throttled phone viewport, check the first paint and time to START. Verify the fallback desktop after a failed model request.
- [ ] At 5:30 PM AST, move the pointer across the scene. Check the reflection against the curved glass, the projected slats and the camera limits in X-ray. Repeat with clouds and rain.
- [ ] Start X-ray with a cold cache. Compare the first reveal with a repeat and verify slow frames, rapid reversal, a failed download and navigation during preparation.
- [ ] Click, tap and keyboard-activate the wall thermometer. Check its credits, links and dismissal. Inspect both zoom limits and camera extremes, then close and reopen X-ray.
- [ ] Check the loading sphere and desk sphere in a cold desktop and phone visit. Activate the sphere twice, watch it settle and test reduced motion and direct articles.
- [ ] Open a folder, return to the desktop, reverse the zoom while moving, then test direct URLs, browser history, reduced motion and the full-page reader.
