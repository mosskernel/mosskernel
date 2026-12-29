---
name: axon
order: 3
tags: [C]
status: active
status_kind: active
repo: https://github.com/mosskernel/axon
url: https://axon.twankuipers.nl
card: "A terminal editor kernel where everything is a plugin. Even moving the cursor."
---
axon is a terminal editor kernel where everything is a plugin. The kernel does one thing: show the file you gave it, as much as fits on screen, and load your plugins. Cursor movement, Vim motions, tabs, LSP, syntax highlighting and the status line all live in plugins, so every one of them can be switched off or replaced.

The real product is the C ABI between the kernel and its plugins. A plugin is a shared object that talks to the host through a versioned struct of function pointers:

```
AXON_PLUGIN = {
    .size = sizeof(struct axon_plugin_desc),
    .abi_major = AXON_ABI_MAJOR,
    .abi_minor = AXON_ABI_MINOR,
    .name = "hello",
    .init = hello_init,
};
```

From 1.0 the ABI is append-only within a major version, so plugins keep working as the kernel grows. The documentation, including a guide to writing plugins, lives on its own site.
