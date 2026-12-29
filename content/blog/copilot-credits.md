---
title: "How running out of copilot credits was a blessing in disguise"
date: 2026-07-13
summary: "In this post, I share my experience with running out of Copilot credits and how it led me to discover a more efficient workflow using a reverse sub-agent approach. I discuss how this workflow has improved my programming experience and the potential benefits of using different AI models for coding assistance."
---
This month two key changes happened:

1. Copilot switched to usage based credits instead of request based credits
2. I am using opencode a lot more

The fun thing about opencode is that, when poorly configured, it just takes your primary model as sub-agent model. So my little programming session turned into over 60% of my credits being yeeted away by using Claude Sonnet 4.6 as sub-agent....

This however, has lead me to a quite odd workflow which I may actually prever of the true sub-agent development style that has been advertised lately. I call it the "reverse sub-agent" workflow: the AI is the main agent, and I am the sub-agent. I talk to a small model to plan out the feature, make it come up with a plan on how to do it, which files to touch, etc. And then I open up neovim, and start typing. 

The craziest thing is, I think it might actually be significantly faster than the "true" sub-agent workflow. By the time that sonnet usually has found enough contex to let Haiku start vomiting out code, I am almost done, by the time it has finished the three review cycles it needed for step 1, I am done with step 2.

I can see myself trying this workflow for the significant future. I will try it with Gemini Flash 3.5 for private programming, and will try out ChatGPT 5.6-luna for work, since it is a cost comparable model to Haiku, but should be magnitudes better that it.

Anyhow, not sure if this is a good or bad idea, only time will tell. We'll see. As usual, send me an email if you disagree or anything else, have a good one.

> *Bye*
