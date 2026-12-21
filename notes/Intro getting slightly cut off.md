---
title: "intro getting slightly cut off (hello doesn’t come in sometimes)"
date: 2023-11-20
tags: []
draft: false
---

1. too early generally causes intro to get cut off (<2.5s)
2. if it’s too late (>4s) nothing comes thru. even with 3s it will sometimes keep ringing
3. ITS BECAUSE OF THE PICK UP SOUND!!! — it doesn’t happen in /webrt-cdemo 
4. prepending a silence of 500ms (the duration oft he pickup sound) to every intro.
5. INCREASING data:= make([]float32, 4800) ti 5300 — didn’t work
6. ~~sanity testing by increasing it to 8000~~ — OK he data array is an array of bytes (0’s) created at a sample rate of 22050Hz (# samples/s). So, 0.5s =⇒ 11025 (= 22050/2) of 0s . So, total is 4800 (previous lenght of silence, wait can we just remove this? — no we need ADDITIONAL 0.5s) + 11025 = 15825 — THAT FIXED
7. using a new TTS which results in the itnro getting cut off, adding 0.5s more silence at the start to see if it fixes it

INVESTIGATE: why did we increase the silence that we prepend from 38050 to 4800
