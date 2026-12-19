---
title: Log Probs vs Raw Probs
date: 2026-12-18
tags:
  - stats
  - bio
draft: false
---

We are interested in likelihood ratios. Why do it in log space?

- Why do we prefer log probs in the ProteinGym ESM2 experiment?

## 1. Symmetry

- Log prob ratios have a symmetric scale in (-∞, ∞), neutral at 0.
- Prob ratios have an asymmetric scale in [0, ∞), neutral at 1.
  - twice as likely = 2
  - half as likely = 0.5

These are not symmetric around 1.

## 2. Ratios multiply, logs add

- When doing multi-mutants you combine sites.
- When multiplying ratios, values can shoot to huge or low values.

## 3. Raw ratios divide, logs subtract

- With raw ratios you divide tiny floats, which could lead to instability.
- With log ratios you simply subtract the log probs.

So despite the ratio carrying the same info, log likelihood ratios are in a symmetric, additive, stable coordinate system.

---

P(sequence) is a learned proxy for how plausible this is as a real functional protein. (It's trained on millions of proteins.)
