---
title: "Muffled Ria Audio - extractFloatArray"
date: 2024-01-14
tags: []
draft: false
---

1. pringint :10 of before and after eFA
2. the reason is that we’re losing precision after eFA. mimic3 sends f64 and we convert to f32
3. use f64 in eFA
4. OK, it’s not the precision. ~~now we receive audio data in f32. on saving it on the flask side it’s clear. but on saving it after eFA it’s muffled. something in eFA makes it muffled. and it’s not precision~~ — the pcm data received directly from Flask was muffled
5. We figured out (based on comparing non-normalized int audio and normalized float audio) that normalization is the cause of muffledness.
6. Sid fixed it by changing the normalization function!!!
