---
name: RelativeLineNumbers
order: 8
tags: [Java, jEdit]
repo: https://github.com/mosskernel/RelativeLineNumbers
card: "Nvimulator's companion: shows each line's distance from the caret, matching Vim exactly."
---
The companion to Nvimulator: a jEdit plugin that shows each line's distance from the caret, so you can read off the count for jumps like `4k`. The caret line shows its own line number.

The fiddly part was matching Vim exactly: closed folds and narrowed lines don't count, soft-wrapped lines are numbered on their first row, and every split counts from its own caret. It works in plain jEdit and in Isabelle's jEdit.
