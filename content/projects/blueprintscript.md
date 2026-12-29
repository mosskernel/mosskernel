---
name: BlueprintScript
order: 1
tags: [C++, LLVM]
status: bachelor thesis
status_kind: thesis
repo: https://github.com/mosskernel/blueprintScript
paper:
  title: Compiler-Driven Optimisation of First-Class Behavioral Contracts via LLVM IR Metadata
  venue: TScIT 45 · University of Twente
  href: https://drive.google.com/file/d/1aXYU10-3Zy06yqvcoS-XL7B02P5R45aJ/view
card: "What if contracts made code faster? A small language that hands its contracts to the LLVM optimiser."
---
BlueprintScript is the language I built for my bachelor's thesis: a strict, pure-integer subset of [Blueprint](#blueprint), small enough to measure properly. The question was simple. Everyone assumes design by contract costs you performance. What if contracts were a first-class language feature, and the compiler used them to go *faster*?

Instead of lowering contracts to inline assertions, the compiler translates pure contract expressions into LLVM attributes and metadata. The optimiser then gets to use them for dead-code elimination, constant folding and more aggressive inlining.

I benchmarked it against hand-written defensive checks, with C++ and its native contracts as the baseline. BlueprintScript never lost to its defensive baseline, and on the mathematically dense and recursive benchmarks it matched or beat C++ at `-O3`. The C++ contract version, meanwhile, showed slowdowns and inconsistent optimisation. The full story is in the paper.
