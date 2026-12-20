# Voice for Mac

**A Mac dictation app for people who think while they speak.**

Speak naturally, change your mind mid-sentence and get a draft that preserves your intent.

## The first customer

A designer or developer working with an AI assistant on a Mac. They know what they want to change, discover exceptions while talking and care about exactly what the assistant will act on.

The first job is to turn a spoken design instruction into a prompt the speaker can trust and send themselves. Test whether the finished draft preserves their decisions and takes less effort to check than their current method.

- Capture the thought with a shortcut and clear recording feedback.
- Use existing transcription models. Evaluate them on the words, corrections and constraints people actually dictate.
- Deliver the result at the original cursor. Preserve a way to recover it if focus moves. Never submit the text.

Treat Voice as an independent Mac product. Keep the existing repository and shared Workbench design foundations for now. Workbench can tell the story of making Voice. A person should be able to install and use Voice without opening Workbench or giving it access to their archive.

## The first design case

Someone considers making the whole widget customisable, then decides to keep the design fixed for launch. They might allow colours, fonts and corner radius later.

| Meaning to preserve | Failure to catch |
| --- | --- |
| Full customisation was an idea they reconsidered. | The prompt instructs the assistant to build a widget editor. |
| The launch design and animation stay fixed. | The draft turns a restriction into an option. |
| The three appearance controls are possibilities for later. | The draft commits to them, changes the timing or adds controls. |

Design the moment after the user stops speaking first. Compare the initial transcript with the proposed cleanup. If an edit changes the timing, show the affected phrase in context and let the speaker keep the original wording. If the transcript itself is wrong, they need a way to type the correction. Neither version is a verified record of intent.

The cheaper alternative is to keep the initial wording whenever a potentially consequential edit appears. Test that first. If people rarely need to intervene, skip a dedicated confirmation step. Never force them to approve every sentence.

## What to design

Try the [internal state preview](../mac/Voice/README.md#state-preview) before changing live dictation. Compare direct insertion with draft review on the same sample. Notice whether you catch the change from “later” to “now” and how much work it takes to continue. Rephrase is a separate, optional study in offering a word in context. Woice is a naming experiment.

The widget carries a short interaction in another app. The main window gives the person a place to work on a draft. Preferences are secondary. These states can share layouts.

| Surface and state | What the person needs | What ends the state |
| --- | --- | --- |
| First use | Understand where audio goes and try the shortcut on a harmless example. Request microphone access when needed. | A successful first draft or a recoverable permission issue. |
| Main window, ready | Start a draft or practise the shortcut. With history off, the window still has a job. | Begin a recording. |
| Widget, recording | Know the mic is live. Keep the cursor in place. Stop or discard. | Stop, cancel or reach the recording limit. |
| Widget, upload and processing | Know whether audio has left the Mac. Honour the upload choice. Explain what cancellation can still stop. | A draft, cancellation or a recoverable failure. |
| Straightforward result | Get the text at the original cursor without switching windows. Never submit it. | The person checks it in the destination app. |
| Main window, draft | Inspect a consequential change, edit the result and copy it. Opening the window changes focus, so avoid pasting into a stale target. | Copy or discard. Keep this session in memory by default. |
| Recovery | Distinguish a retained clip from a completed transcript. If focus moved, preserve the text and avoid the wrong field. | Retry transcription, copy the text or discard, as appropriate. |

Also cover denied access, an unavailable shortcut, silence, the ten-minute limit, no network, a failed clipboard write and Escape during processing. Use the existing light and dark themes, Reduce Motion and Reduce Transparency. Keep provisional words optional, especially for screen sharing.

## Scope

- **Public beta.** One Mac dictation flow. Start with English design prompts. One authored widget with consistent motion, typography, form and colour. Keep functional preferences for the shortcut, access, audio feedback, delivery and data handling.
- **Private tools.** Keep the [widget editor](../mac/Voice/README.md#widget) for designing the shipped experience. Keep [speaking review](speaking-review.md) for personal experiments. Preserve existing presets and review behaviour in the personal build.
- **Personal trial.** Try [account history](../mac/Voice/README.md#account-history) with the first user before wider access. The [guitar tuner](../mac/Voice/README.md#guitar-tuner) works separately on Mac and mobile. It needs no account.
- **Later candidates.** Optional colours, fonts and corner radius. A weekly waveform avatar could use local, opt-in summaries of rhythm. Avoid retaining audio for decoration. Meetings, games, coaching and a reference library stay outside this release.

## What we know

[Apple](https://support.apple.com/en-gb/guide/mac-help/mh40584/27/mac/27) already provides system dictation. [Wispr Flow](https://docs.wisprflow.ai/articles/5373093536-How-do-I-use-Smart-Formatting-%26-Backtrack) handles spoken corrections and offers undo for eligible edits. Its [developer features](https://wisprflow.ai/features) address AI coding workflows. [Microsoft Speaker Coach](https://support.microsoft.com/en-us/powerpoint/rehearse-your-slide-show-with-speaker-coach) already covers pitch, pace and fillers. These capabilities establish overlap. They tell us little about willingness to switch.

[Kumar, Paek and Lee](https://www.microsoft.com/en-us/research/publication/voice-typing-new-speech-interaction-model-dictation-touchscreen-devices-2/) studied how the timing of feedback and correction affected email dictation on touchscreens. Their results motivate measuring correction effort. We still need to test the proposed interaction on Mac prompts.

In an offline check of [Smart cleanup](../mac/Voice/transcribe.mjs), a mock transcription returned “I mean, keep the animation fixed and let people change the colours later.” A simulated editor removed the opening filler and changed “later” to “now”. The current guard accepted the change. Separate examples changing 16 to 18 and removing “do not” were rejected. This identifies a gap in the guard. It tells us nothing about how often a real model makes that mistake.

## How to decide whether to launch

1. Start with ten real, non-sensitive tasks from Ajinkya's own work. Before speaking, jot down the intended change, exclusions and anything still undecided. Include a straight request, a reversal, a tentative idea, a number, a file name and a quoted phrase. Keep a few unseen examples for retesting.
2. Compare Voice with the person's usual method on comparable tasks, varying which comes first. Measure time to a usable prompt including corrections, missed or invented instructions, and unnecessary interruptions. Separate recognition mistakes from cleanup mistakes. Count a change from a possibility to a commitment as a meaning error even if every noun survived.
3. Use a mock-up of the difficult case with five people who already dictate prompts. Once a distributable build exists, let them choose their own tool for a week. Look for repeat use on fresh tasks and an example they can explain. Keep an explicit record of why they went back to their old method. These are pilot sizes, not evidence of market demand.
4. If the extra review adds work without preventing mistakes, cut it. If people consistently prefer their existing workflow, revisit the audience or problem before adding features. A good-looking widget earns a trial. The working hypothesis is that reliable drafts earn repeat use.

## Before external use

The current build needs this checkout, Node and a personal Groq key. Keep it private. Decide how a standalone build will obtain transcription, cover costs and handle provider retention before offering a free plan. Verify the no-training terms for each processing path before promising them. Explain upload and deletion separately from optional local history. Participation in research requires a separate choice. Do not collect recordings or prompts by default for evaluation.
