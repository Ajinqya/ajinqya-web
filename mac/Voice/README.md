# Workbench Voice Mac Trial

Test whether controlling the upload and transcript is worth a separate app. This personal build runs from this checkout. It does not require an Apple Developer subscription, a web server or a production deploy.

[Voice changelog](../../docs/changes/voice.md)

## Try It

1. Run `bash mac/Voice/build.sh` from the repo root and launch [Workbench Voice](<.build/Workbench Voice.app>). The main window holds settings and history. Closing it keeps Voice in the Dock and the shortcut active. Click the Dock icon or Voice in the menu bar to reopen it. Quit Voice before rebuilding.
2. In a text field, double-tap Option to start hands-free dictation and double-tap again to stop. The first time, allow microphone access and wait for Pop before speaking. Recording starts as soon as access is granted unless you cancelled. For hold to talk, hold Option alone until you hear Pop. Release it to stop. If you release Option during the permission prompt, Voice stays idle. Drag the waveform to move it. The checkmark stops recording and the cross cancels it.
3. In Dictation or Shortcut, use Change beside Start to record a key combination or double-tap Option. Stop defaults to Same as start. You can give it a separate chord, a tap of Control or Option, or Double Option when Start uses a chord. With a separate Stop, repeating Start does nothing during hands-free recording. Hold to talk is independent. Choose Option, Control or Off. Pop plays on the first audio packet. Bottle plays once when recording stops or is cancelled. Choose and preview each cue separately from 14 system sounds or Off. Volume applies to both.
4. In Dictation, choose Paste and copy. If you see Request access, click it and allow Workbench Voice in System Settings > Privacy & Security > Accessibility. Voice copies each successful transcript and pastes it at the cursor or replaces the text you selected before dictating. It never submits text. Without permission, or if Voice detects a change in focus or selection, press Command + V to paste. There is no transcript panel. Choose Copy only to skip insertion.
5. Ask first waits for Transcribe before sending audio and vocabulary to Groq. Choose On stop to send when you finish speaking. Escape discards the clip during recording or cancels pending transcription before delivery, even with the hold key down. At ten minutes Voice stops, keeps the clip in memory and asks for confirmation. Clips above 16 kHz are downsampled to 16 kHz on this Mac if needed before upload. Recording does not stream audio.
6. Open History > This Mac. Choose On to save future successful transcripts, including automatic inserts. Search, copy or delete individual entries, or confirm Clear all. Turning history off stops new saves and leaves existing entries intact.

## Microphone

Open Dictation and choose a microphone for Voice. System default follows the Mac at the start of each take. Picking a device directly leaves other apps alone. To use an iPhone at your desk, choose it under Backup microphone. The backup is off until you select one. Voice skips the built-in mic when the Mac reports a closed lid, even if macOS still lists it as the default. An external display alone does not change the input.

Voice opens one device at a time. It tries the backup only if the first device is unavailable or cannot supply the first audio packet. Connection is silent. The widget opens and the timer starts with the first audio packet. Releasing a hold or cancelling while connecting prevents a late start. Hover over the waveform for the mic name and stop gesture. Permission requests and input errors remain visible.

Silence is valid audio. If a mic disconnects during dictation, Voice stops instead of switching sources. For a take of at least a quarter of a second, choose Transcribe or discard, even with On stop selected. Review stays local. A closed lid may put the Mac to sleep, which cancels the session as before.

## Guitar tuner

Choose **Window > Guitar Tuner** on Mac. For iPhone and Android, open `/tuner` on an HTTPS deployment in Safari or Chrome, or serve just the [standalone folder](../../public/tuner/) over HTTPS. You can add the page to your home screen. Supported browsers cache the tuner after the first successful visit for offline use. The development address on the Mac only works on that Mac.

Tap **Start tuning**, allow the microphone and pluck one open string at a time. Mute the other strings. Auto chooses the nearest standard guitar string (E2, A2, D3, G3, B3, E4 at A4 = 440 Hz). Tap a string to lock the target. Check the string and pluck again if the note looks wrong. Harmonics can confuse detection. Beyond a semitone from the target the tuner withholds tightening and loosening advice.

Pitch detection runs on the device. The tuner never uploads or saves audio. Stop tuning or close the window to release the microphone. Starting dictation also stops tuning.

## Account history

1. In the existing Supabase project, apply [voice-history.sql](../../docs/voice-history.sql) once. The separate table uses the signed-in user's ID and row-level access policies. Keep the Workbench owner's access rules and registration settings intact.
2. Use the existing Google provider. In Authentication > URL Configuration, add `com.ajinqya.workbench.voice://history` to the allowed redirect URLs. Keep the existing site URL.
3. Rebuild if you change `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the checkout's `.env.local`. Use the project's public `sb_publishable_` key. Never put an administrative key in the app.
4. Choose **History > Account > Sign in with Google**. Turn on **Save to account** to save future dictations for this session. Use **Refresh** for changes made elsewhere. Sign out or quit to forget the session on this Mac. Sign in and opt in again on the next launch.

Account history stores final text, identity, entry ID and time. Project administrators can access those records. Existing local history, recordings, speaking reviews and preview data stay out of this table. Local and account saving work independently. Deleting in one view leaves the other copy intact. Turning saving off cannot recall writes already sent. Failed saves do not retry automatically.

For development, run [history.sql](Tests/history.sql) with `psql -v ON_ERROR_STOP=1` only in a fresh disposable PostgreSQL cluster. It creates test roles and a mock auth schema to check isolation between two accounts, anonymous access and deletion.

## State preview

Choose **State preview** beside Voice in the main window, or **Window > State Preview** (⌥⌘P). This internal window starts at the end of a recording. While it has focus, the normal recording shortcut stays idle. Use the buttons in the preview.

1. Start in **Processing**. Choose **Play from here** to see the result. **Replay stop** includes the last moment of recording. **Hold state** cancels the sequence and leaves the current state available to inspect. The waveform still moves. Escape returns to Ready.
2. Compare **Insert text**, **Review draft** and **Recovery** in Result. Adjust the simulated wait, try the status line or turn on **Ask first** to stop before upload. For Insert text the draft appears as the widget begins closing. The widget reads the current Widget style. Preview controls never save over it.
3. In **Draft review**, try Timing, Number and Long prompt. Compare the suggested change with the transcript or edit the draft yourself. **Rephrase** offers one hand-written example for each unchanged sample. Try the word, keep the draft or undo the rephrasing. Reset draft restores the sample. Changing samples replaces any edits.
4. Choose **Recovery** in the sidebar to try each issue and its next action. Use **Recording**, **Ready** and **First use** to work backwards. Select any state directly to interrupt playback.
5. Switch the preview theme and try different type sizes, widths and working names. The name appears on the simulated app windows. Each state's design note saves in local preferences. Use sample text only. Other preview settings and edits last for this app session.

All preview recordings, permissions, provider requests, edits, delivery and recovery actions are simulated. Copy draft changes the sample button label only. The preview never accesses dictation history. Woice is a working name. The rephrasing and draft review ideas do not change the actual dictation flow. See the [launch brief](../../docs/voice-launch.md).

## Speaking review

Open **Review**, choose **Explain an idea**, **Email** or **AI prompt**, then choose **Record for review**. Speak for about a minute. Choose **Stop and review** or repeat the dictation gesture. Escape discards the current take. The global shortcut still starts ordinary dictation when idle, even with Review open.

- Hover over the graph to inspect pitch and mic level. Click to start playback there. The pitch label shows the median of detected pitches. For each quiet gap, playback starts up to 1.5 seconds earlier so you can hear the surrounding thought.
- With Auto or English selected on macOS 26, an installed English speech model can add a transcript. Click a phrase to hear it. Estimated words per minute uses the local transcript and the full recording, including pauses. It appears after five seconds of recorded audio. If speech recognition is unavailable, the graphs and playback still work.
- Choose **Record take 2** to try one change. Switch between takes and listen for whether your intended point is easier to recover. See the [speaking experiment](../../docs/speaking-review.md) for a way to check progress.

Review uses the same microphone and ten-minute limit as dictation. Even with On stop enabled, review bypasses Groq, clipboard, paste, cleanup and History. Voice keeps up to two takes in memory. Clearing them, closing the main window or quitting releases them. Switching tabs keeps them. Review never downloads a speech model or uses your recordings for training.

## Paste and Cleanup

If copying fails, Voice keeps the final text in memory. Choose Copy to retry or Discard to release it. Starting a new take brings you back to this choice. Quitting still releases the text. Retrying a copy does not repeat insertion, transcription or history writes.

Smart cleanup checks numeric tokens before accepting a rewrite, including common currency signs, percentages and signed numbers. This check cannot establish that a rewrite preserves the meaning of a sentence.

With On stop and Paste and copy, no confirmation is needed. Inside Voice, dictation inserts text directly into the active text editor. Vocabulary stays editable during recording and processing. Moving the caret, changing selection or switching fields leaves the transcript on the clipboard.

For other apps, enable Workbench Voice under Privacy & Security > Accessibility in macOS. Recheck this after replacing a locally signed build. If the setting is on but Voice still shows Request access, remove the old Voice entry, add the installed copy from Applications and reopen Voice.

Voice checks that the original app and focused element still match after transcription. It also checks the caret and selection where the editor reports them. It never reads the selected words. Custom editors may expose only a container or window, so keep the same field in focus. Voice sends Command + V once to the original app. If keyboard events are unavailable, it only tries a direct text write for a known selection. It never sends Return. Secure input, password fields and multiple reported selections block automatic paste.

For Electron and web editors, Voice uses the focused element or its editable parent first. It only requests a new accessibility tree if the app exposes no focus beyond the window. If focus is missing or only a window is visible, Voice checks again after 100 ms in the same window. Terminal panes can move their cursor as output arrives, so Voice checks the pane rather than the character offset. Known terminals, including Terminal and iTerm2, get single-line paste only. Text with control characters or line breaks stays on the clipboard there. An editor can ignore Command + V. The transcript stays on the clipboard for manual paste.

In Dictation > Clean up, choose how to handle the text before it reaches the clipboard, field and optional history.

- Smart (default) removes common hesitations and repeated English starts such as “I have I have” locally. It keeps emphasis such as “very very”. When it detects a retake such as “scratch that”, grammar slips or run-on sentences, it can send the transcript to [Groq GPT-OSS 20B](https://console.groq.com/docs/model/openai/gpt-oss-20b) for editing using the same key. This uses additional API tokens. Voice gives the edit 850 ms and falls back to the local result on timeout, errors or suspicious changes. Edits can still change meaning. Check important wording before sending.
- Fillers only removes common hesitations such as “um” and “uh” on the Mac with no extra request.
- Off keeps the Whisper transcript unchanged.

## Widget

Open Widget to tune the floating panel. Replay uses the same speed as the shortcut. Show word and Hide word switch the example in the preview only. The preview uses synthetic input, never the microphone or clipboard. Changes save automatically on this Mac.

In Frame > Size, hide Timer or Action buttons independently. Hide both for just the display. Hidden items leave no gaps. Their settings return when shown. Use your stop shortcut or release the hold key to finish and Escape to cancel. If the stop shortcut cannot register, the buttons return for recording. Confirmation and recovery controls always stay available.

- Motion: select ¼× (default), ½× or 1× for both directions. Edit individual stages reveals the dot, line and rectangle controls. Stage durations are measured at 1×. The summary shows actual times at the selected speed. Reverse other animation copies the opposite timings and mirrors its curves.
- Waveform: compare nine level-based shapes and three Metal shaders. Contour follows the volume history, Braid draws three strands and Comet tilts each bar. Live words controls recording independently of preview samples.
- Silk folds fine threads, Ferro raises magnetic peaks and Arc branches into sparks. Loudness controls height. Pitch changes the spacing of the pattern. Set Pitch response to zero to follow loudness alone. The preview simulates pitch. During recording, Voice estimates pitch from the latest 40 ms of audio off the capture thread. With no pitch estimate the pattern uses neutral spacing. Processing uses a synthetic pulse. Bars stand in while Metal loads or if unavailable.
- Type: edit words and the timer separately. The horizontal and vertical offsets move only the ink in physical display pixels. Negative values move left or up. Centre resets one axis. Try Pixels, Dots, Workbench, Mono or an installed font with custom size, scale, weight and letter spacing. Characters missing from the matrix use regular type.
- Word display: Overlay keeps a faint signal behind each word. Cutout uses reversed lettering, Split puts the moving line below the word and Solo hides the meter while a word is visible. Try different sample lengths without recording.
- Glass: switch between Flat and Glass. Set corner radius, reflection, rim strength and the inner shadow's strength, blur and vertical offset. Reduce Transparency hides the reflection.
- Frame: adjust the outer radius and button radius, link padding or set each side individually, then set each of the three gaps. In Stroke > Outline, choose a token, an independent solid OKLCH colour for each theme, or Match waveform for the current signal colours. The opening dot and line keep their own colour setting. Recording and processing share one size. The same outline applies to prompts and errors. Set thickness to 0 pt to remove the outer edge. The panel has no system shadow. Glass > Rim controls only the inner display.
- Colour: Token follows one semantic role in both modes. Solid and Gradient use independent light and dark OKLCH values. Editing a theme here only switches the preview. Colours outside sRGB render at lower chroma without changing saved values.
- Presets: Graphite, Ion, Ember, Tide, Silk, Ferro and Arc change the signal and colours without replacing your type, glass, frame or reveal timing. Save a named version to keep the full combination, or export a JSON snapshot. Font files are not included. Reset all restores the defaults without deleting named presets.

The [settings model](WidgetStyle.swift) keeps the experiment separate from shared design tokens. JSON stores milliseconds, point sizes, normalised Bézier coordinates and OKLCH channels. It contains the preset name, note and visual settings only. Export does not change the design system.

## From Voice to Workbench

Start with the [shared foundations](../../src/lib/workbench-foundations.ts). The [build export](export.mjs) passes the Graphite role pairs and component recipes to the Mac app. The [slider](WorkbenchSlider.swift) uses the shared track, fill, handle, sizing and motion in settings and State preview. Its 32 pt hit area does not shrink with the thumb. A separate stepped range exposes its value to accessibility tools.

Save product experiments as named Widget presets. For example, moving the timer up one pixel is a local optical correction. If only the outline looks faint, first change the role it uses. If several controls using that role have the same problem, compare the role in the web Design System editor in both modes before changing the foundation. Check the consumers and record the reason. Only promote a new rule once it works in a second context.

Apply in the web editor saves browser settings. It does not rewrite Swift, repository defaults or the installed app. A shared default needs a reviewed source change, a fresh build and verification in both products. Widget JSON is a record of an experiment, not an automatic theme import.

## Live Words

With Live words on (default), the glass display shows provisional English words one at a time as you speak. The waveform stays visible behind the pixels and returns to full strength during pauses. Stop or cancel clears the words. Turn this off under Widget > Waveform for screen sharing. This preference stays separate from visual presets.

On macOS 26, Auto and English use the installed dictation model for earlier word updates. If it is unavailable or fails before the first result, Voice tries the installed speech transcription model. Each prefers English (India). Voice never switches models after words appear, so the preview does not replay earlier speech.

Voice reads the same audio buffer as the recorder, without a second microphone session, model download or network stream. If neither model is available, or Hindi or Marathi is selected, the widget shows the waveform alone. Auto can mishear other languages in the English preview. It still uses automatic language detection for the final transcript.

These words stay in memory. Voice never pastes, copies, saves or uploads them. The final transcript can differ. On stop and Ask first still determine when Voice sends the recording to Groq.

## Data Boundary

A short-lived local Node helper reads GROQ_API_KEY from the checkout’s .env.local at transcription time. It receives audio and settings over an anonymous pipe and sends them directly to Groq. The key is not included in the app. No Workbench server session is reused and the production route is unchanged. Never distribute this personal build. It depends on this Mac’s Node and checkout paths.

Both history options start off. This Mac stores plain text and timestamps in `~/Library/Application Support/Workbench Voice/History.json` when enabled. The file is not separately encrypted and may be included in Mac backups. Voice does not sync this file. [Account history](#account-history) has its own opt-in. Clips stay in memory for retry until discarded or successfully transcribed. Cancelling after upload cannot recall audio already sent. Settings including vocabulary persist locally. Check [Groq data controls](https://console.groq.com/docs/your-data) before using sensitive content.

Each successful transcription replaces the system clipboard, even when history is off. Clipboard managers may keep their own copies. If the clipboard write fails, retry Copy in the main window before the next recording. Cancelling a pending transcription leaves the clipboard unchanged.

## Development

The [app icon](Tools/AppIcon.swift) uses a two-peak waveform, simplified to five strokes at small sizes. The build renders the icon at standard and Retina sizes and bundles it before signing, so Finder and the Dock use the same artwork. In settings, line tabs sit 20 pt below the title. The tab row draws the divider behind the selected underline on the same baseline.

The build uses Swift 6, the macOS command line tools, Node 24 and the web project’s installed packages. It exports Graphite semantic colours and button metrics from [Workbench foundations](../../src/lib/workbench-foundations.ts). The main window uses the Workbench type scale, installed Overused Grotesk faces (system fallback), square buttons, segmented controls, line tabs and optical variants from the [icon library](../../src/lib/icon-drawings.ts). Browser-local edits do not sync. Rebuild to refresh the exported defaults.

The recording panel keeps the original field focused. It measures 208 × 32 pt with 24 pt controls and grows with the selected control size. At the default ¼× speed the dot appears in 160 ms, widens in 320 ms and reveals the panel vertically in 480 ms. Capture starts immediately. Exit takes 720 ms and never delays copying or pasting. The default 1 pt bars follow the microphone and peak at 22 pt. When recording stops, the elapsed timer freezes, the waveform pulses, Cancel stays available and the checkmark is disabled. Reduce Motion skips the reveal and keeps the processing meter still. There is no idle panel.

Voice observes modifier changes and compares aggregate input counts to distinguish bare presses from shortcuts and clicks. It does not inspect typed characters in other apps. Double Option needs two taps shorter than 350 ms each, up to 350 ms apart. Holding the chosen key for 350 ms starts hold to talk. Completing a custom start shortcut during a hold switches to hands-free recording without restarting the microphone. Existing custom shortcuts retain the extra hold-key tap until Start or Stop is changed. Voice checks a separate stop chord for conflicts before saving it and only reserves it while starting or recording.

Run `bash mac/Voice/test.sh` for synthetic audio, cleanup, trigger behaviour, isolated helper and light/dark rendering checks. On a Mac display, use `VOICE_WINDOW_TEST=1 bash mac/Voice/test.sh` to also exercise temporary shortcut registration, conflicts, sound loading, private clipboard, paste events and window sizing. No microphone, real key or provider requests are needed. For a device check, test recording, Escape before upload, insertion in a blank field, replacing a selection, changing the selection during transcription, switching apps before insertion and a failed connection. This version has no saved drafts or iPhone client.
