# Speaking review

Can Ajinkya explain a new design decision aloud as clearly as he can write it? Start with [two local takes](../mac/Voice/README.md#speaking-review). The following checks are a proposed experiment. Voice displays observations and a question for each purpose. It does not grade the answer.

## What counts as good

| Situation | Evidence the message worked | What to inspect if it missed |
| --- | --- | --- |
| Explain a decision | After one listen, a colleague can restate the choice, why it matters and the next step, if any. | Where did the choice become clear? Did the reason get buried in supporting detail? |
| Dictate an email | A reader can identify the request, owner and any deadline from the text. | Did the spoken request contain those details? Did transcription change a name, number or negation? |
| Prompt an AI | The first response satisfies the requirements written down before speaking. | Compare the spoken and typed prompts in fresh conversations with the same model and settings. Repeat if results vary. Separate omitted constraints from model failures. |

The goal changes with the task. Exploring an idea aloud can help form it. Leave that activity ungraded. For text tasks, only the resulting words reach the audience. Pitch and timing are most relevant when someone actually hears the speaker.

## A first test

1. Pick a real decision. Write a private answer key with the point, reason and desired action in fragments. Avoid writing a script. For example, move the controls below the preview, keep the design visible, try it on mobile.
2. Explain it in one take. Before replaying, write down what you think a listener heard. Then listen without looking at the transcript. Where did each part become clear? Mark details that are missing, changed or hard to follow. Check the audio before attributing a transcript error to yourself.
3. Try one change. Lead with the decision, finish the reason before adding detail, or leave space before the request. Record take 2 and listen again. Keep the change only if it helps recover the intended message.
4. When possible, let a colleague hear one take once and ask them to explain the decision in their own words. For a fair comparison, use different listeners for the two takes and vary who hears which version. Listening to both in sequence teaches the answer. A self-review alone is useful practice but cannot establish what another person understood.
5. On another day, try a fresh decision of similar complexity with no rehearsal. Compare first takes across several topics. A better second take on the same topic may just reflect familiarity. For a writing comparison, alternate which medium comes first across topics.

For a minimal progress log, keep the date, task, which intended details came through, which needed clarification and one change to try. Keep it outside Voice for now. No recording is needed in that log. Decide whether to add private, opt-in progress history only after trying this manually.

## How to use examples

Study a specific technique in a similar situation. [Patrick Winston's MIT lecture](https://ocw.mit.edu/courses/15-371-innovation-teams-fall-2024/Unzc731iCUY_transcript.pdf) offers a way to open by telling listeners what they will gain. [Apple's SpeechAnalyzer session](https://developer.apple.com/videos/play/wwdc2025/277/?time=321) moves from an abstract API to a concrete use in Notes. Try that transition with a design decision. Use a colleague's unscripted explanation with their permission as a closer comparison. A rehearsed talk is a poor reference for spontaneous pitch or pace.

The listener check adapts [AHRQ's teach-back approach](https://www.ahrq.gov/teamstepps-program/curriculum/communication/tools/teachback.html). The focus on a single message and action borrows from the [CDC Clear Communication Index](https://www.cdc.gov/ccindex/tool/faq.html). These are adaptations from health communication, not validated scoring systems for dictation. [Toastmasters](https://ccdn.toastmasters.org/medias/files/department-documents/education-documents/evaluation-resources/english/8103e-evaluation-resource-ff.pdf) evaluates clarity and vocal variety separately. Use those lenses when listening.

## Interpreting the graph

Voice examines 40 ms frames. The pitch estimate uses normalised autocorrelation over roughly 65 to 420 Hz. Missing pitch can indicate unvoiced speech or an unclear signal. Harmonics can produce octave errors. Mic level is a digital level relative to full scale (dBFS). Distance, room noise, gain and automatic processing all affect it.

A shaded gap marks at least 400 ms below a threshold between louder frames. The threshold is 24 dB below the recording's 95th percentile frame level, with a lower bound of −60 dBFS. These are experimental detection settings. Background sounds, breaths and recording cues can affect them. [Research on pause location](https://www.cambridge.org/core/journals/applied-psycholinguistics/article/effect-of-pause-location-on-perceived-fluency/D8EF194FCD2C5FBF0D6BA49EF6F0624E) suggests that where a pause occurs matters to perceived fluency. Replay the phrase before interpreting the gap.

Before giving advice, check a few real clips by ear. Compare the displayed pitch with a second estimator such as [Praat](https://fon.hum.uva.nl/praat/manual/how_to_choose_a_pitch_analysis_method.html). Manually mark quiet intervals and count words to find missed gaps, false detections and transcript errors. Keep the same microphone and distance when comparing takes. Synthetic tests establish basic behaviour only.
