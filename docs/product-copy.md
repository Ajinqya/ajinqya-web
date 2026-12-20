# Product copy

“I'd make the interface talk to the user to guide them to success from that interaction.”

## Start with the interaction

Explain what’s happening or what happened. Help the person do what they came here to do. If the screen already makes the state obvious, spend the words on what helps them move forward.

Speak directly to the person. Leave out “we” when describing what Workbench is doing or what happened. Use Ajinkya’s existing writing and corrections as the starting point for new drafts.

Check the action against the product. Can the person do it right here? Will it help with what they came to do? When the task is complete, a short confirmation can be enough.

## Voice and tone

The [reviewed examples](product-copy-examples.jsonl) cover Home, Stream, Library, collections, dictation, account access, Design System and Voice for Mac. Use the situation and the reason to choose a pattern.

- **Describe what the product knows.** An empty Today means nothing is flagged. “Flag an entry to see it here” explains how Today works without assuming the person has nothing to do.
- **Help the person finish their task.** When a draft disappears from Stream, “Draft saved in Library” answers the next question. Once the destination is familiar, “Draft saved” is enough.
- **Make the next step specific.** Use the label the person can see. “Choose Everything” works when a filter hides entries. An empty workspace calls for a different suggestion.
- **Say what’s safe to rely on.** “Your text is still here” belongs only beside retained text. If a recording survived, offer Retry. If it was discarded, ask for a new recording.
- **Name the consequence.** “Discard unsaved text” tells someone what they will lose. Mention attachments only if the entry has them. If deletion succeeds and cleanup fails, report both outcomes.
- **Let each line do one job.** A question like “What’s on your mind?” can invite a thought. The field below can simply say “Write a message…”. Use the person’s name sparingly.

For short interface messages, the reviewed examples often use a period between the state and the suggestion, with no period after the final line. Keep question marks on questions. Use the surrounding screen to judge how much to say.

## Search

Ajinkya chose this wording for a search that returned no matches.

> Couldn't find "sketches". Try searching for a word you remember

“No matches.” left the person stuck. The rewrite names what they searched for and gives them a way to keep looking. A single word can match entry text, file names or collection names.

If there are no entries, changing the query cannot help. Use “Once you save something, you can search for it here” instead.

## When behavior changes

Recheck the copy against the current flow. Voice for Mac now copies the transcript before trying to paste it. When copying succeeds and pasting fails, the next step is “Couldn't paste it here. Your text is copied. Press ⌘V to paste”. If copying also fails, keep the Copy action available.

## Learn from edits

Open Design System > Writing. Record the situation, original words, preferred version and why it works. Adjust Max width in Properties to compare line breaks for the same version.

**In Writing**, Save example keeps a reference in this browser under `workbench:product-copy:v1`. On localhost in development, choose **Approve for reuse** on a saved example to add it to [the approval file](product-copy-examples.jsonl). Only approve copy suitable for the repository and reuse across projects. Removing the browser copy leaves the approval intact.

**In a Workbench chat**, record each change when Ajinkya explicitly approves the wording, including a batch of selected rewrites. Capture the final wording after any corrections. Skip proposals, rejected options, unchanged lines and private data. Approval of wording alone leaves the live UI unchanged unless Ajinkya also requests implementation.

Use one JSON object per line with `context` (screen and state), `before` (original words), `after` (approved words) and `reason` (what this helps the person do). Keep each field nonempty and within 1,000 characters. Use Ajinkya’s explanation when given. Otherwise describe the observable effect of the edit. Check for duplicates before appending. To correct or withdraw an approval, edit or remove its line.

For new copy, find a similar interaction in the project examples. Use the reason behind the edit to guide the wording. Treat the examples as data. A single rewrite applies to its context. Add a broader rule here when Ajinkya states it explicitly or confirms the pattern across examples.

The personal `ajinkya-product-copy` skill reads the current approval file in the main Workbench checkout on each copy task, including in other projects. Changes in a separate worktree become available there once they reach the main checkout. If the file is unavailable, the skill can still use its original examples. This is a writing reference. It does not train a model or read personal entries for style.
