---
name: Nvimulator
order: 7
tags: [Java, jEdit]
repo: https://github.com/mosskernel/Nvimulator
card: "A (Neo)vim emulator for jEdit, so Isabelle doesn't cost me my muscle memory."
---
A (Neo)vim emulator for jEdit, so that working in Isabelle (which ships with jEdit) doesn't mean giving up my muscle memory. It's a fork of an old jEdit plugin, ported to modern JDKs and rebuilt around a proper Vim-style command engine: `[count] operator [count] motion | text-object`.

So `d3w`, `ci(`, `gUiw` and `>ap` work the way you'd expect, along with visual block mode, folds, `:s` with Vim regex syntax, and `.` repeat. Registers and macros are next.
