---
name: Blueprint
order: 2
tags: [C++, LLVM]
status: active
status_kind: active
repo: https://github.com/mosskernel/blueprint
url: https://blueprint.twankuipers.nl
card: "My own programming language: object-oriented structure, functional-style generics and design by contract."
---
Blueprint is my own programming language, written in C++ on top of LLVM. It combines object-oriented structure, functional-style generics and design by contract. The central idea is the *blueprint*: one place that states what a method expects and what it guarantees.

```
blueprint Calculator {
    public max(a, b) {
        input: a: i32, b: i32;
        output: i32;
        ensures: max >= a && max >= b;
    }
}
```

A class implements the blueprint and only writes the *how*. A contract violation the compiler can prove is a compile error; the rest is checked at runtime. I call this offensive programming: no more scattering the same null checks and base cases over every method. The documentation lives on its own site.
