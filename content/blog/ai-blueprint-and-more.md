---
title: "AI, Blueprint, and more"
date: 2026-12-14
summary: "In this post, I share my recent experiences with AI: workflows that work, workflows that don't, progress on Blueprint, and some other thoughts and updates."
---
Today will be less of a rant and more of a sharing of my recent experiences with AI. I have been experimenting with different workflows, some of which have been successful, while others have not.

Firstly, the 'reverse sub-agent' workflow I mentioned in a previous post has gone outof the window. It was a good experiment, and it definitely worked, but the difference in speed and accuracy between the models then (gpt-5.6-luna, claude-sonnet-4.6) and what I am using now (basically exclusively claude-opus-5.5, with a sprinkle of gemini-neon for knowledge work) is on a different level. The current models *just work*. They are speedy, they don't vomit out completely wrong code, and they are able to understand context much better. The only thing that I am not yet sold on are the publicly available skills, but I am working on my own set of skills and tools in the background and will probably be sharing more about that in the future.

Next to that, these new models and workflows have allowed me to significantly pick up the pace of development on Blueprint. I have completely reviewed and revised the documentations (which were co-authored by gpt-4 mind you) to be clearer, more concise, and more consistent. Using these renewed docs I have been able to create a clearer roadmap for the project, and using this have been able to pump out features much faster.
At this pace I foresee Blueprint being in an actually usable state by even the end of next year.

Another passion project that has received some of this attention is `axon`. Axon is a terminal editor *kernel* in which virtually anything and everything is a plugin. I have written the first version of the ABI for the kernel, and have made some basic plugins for it. Some of the next steps are creating some more advanced UI plugins for dropdown menus, search boxes, etc. And after that I will start looking into LSP integration, which will allow me to actually use it as a terminal editor.

Another super useful tool that I have been working with is Google Stitch. It has really allowed me to create some beautiful frontends for my projects (such as the axon and blueprint documentation sites). Definitely recommend at least checking it out.

Anyhow, that is it for today. I think I might start doing more of these posts, since I have been doing a lot of experimenting and learning lately, and I think it would be nice to share some of that. As usual, if you disagree with anything I said, or have any questions, feel free to reach out to me via email.

> *Bye*
