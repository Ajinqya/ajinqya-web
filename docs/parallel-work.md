# Parallel work in Codex

[Visual roadmap](workbench-roadmap.html) · [Branch rules](../AGENTS.md#starting-a-thread-in-ajinqya-web) · [Project histories](changelog.md#projects)

## Keep one project in the sidebar

Use one planning thread called **Workbench / Queue** under `ajinqya-web`. Keep the current shortlist in that thread. Use a separate thread for each deliverable. Put the subject first so it stays visible when Codex truncates titles. Archive completed threads after verifying integration. The branch and changelog preserve the history.

Example queue, for illustration only.

| State | Thread title | Branch | Owns or waits for |
| --- | --- | --- | --- |
| Doing | Toast · spacing and timing | `refine/toast` | Toast editor and preview |
| Ready | Voice · review playback | `refine/voice-playback` | Native playback files |
| Ready | Tuner · low notes | `fix/tuner-low-notes` | Web pitch detection and tests |
| Waiting | KBD · extract shared control | `maintain/shared-kbd` | Wait for any edits to shared recipes |
| Review | UI · package options | `explore/ui-package` | Decision only, no changes to shared files |

A question or investigation can stay read-only. Give every build its own confirmed branch, [Codex worktree](https://developers.openai.com/codex/app/worktrees/) and preview port. Start with three independent builds and one review at a time. Adjust based on how quickly you can review results.

## Start a task

Copy a brief into a fresh thread. Give it enough context to work without reading other chats.

> Improve Toast spacing in the Studio and the actual workspace. Keep timing unchanged. Own the Toast editor and preview. Flag shared token changes before editing. Show a narrow-screen preview and a long message. Start from the latest remote main and confirm the branch name with me.

The agent checks `git status -sb`, `git worktree list` and `git fetch origin main`. It reports the proposed branch and base, waits for confirmation, then checks the new branch starts at the fetched commit. If Codex already opened a detached worktree, verify its base and create the confirmed branch there. Preserve dirty work before any switch. Never copy secrets or real workspace data into a preview.

## Run in parallel

- **Independent files** can move together. Voice playback, web pitch detection and Studio layout are good candidates.
- **Shared contracts** need an owner. Identify who edits `workbench-foundations.ts`, shared CSS, package manifests, lockfiles and export formats. Agree on the interface before other threads consume it. Sequence edits to the same file, including shared logs.
- **Dependent work** can prototype with a fixture. Integrate the prerequisite first, then bring the new main into the dependent branch and test against real code. Never build a chain of unpublished branches by default.

## Finish one at a time

1. Move the thread to Review with the branch, base SHA, files touched, preview, checks, known gaps and dependencies.
2. Run the [pre-push review](../AGENTS.md#before-every-push). Add a short dated entry to each affected project log, newest first. For a new project, create `docs/changes/<project>.md` and link it from the index. Keep private notes and unreleased experiments out of public assets.
3. Review main again after each integration. If it advanced, reconcile overlapping work and repeat the relevant checks. Push only when authorized. Verify the remote commit and mark the task Done with its SHA. Archive once no uncommitted work depends on that checkout.
