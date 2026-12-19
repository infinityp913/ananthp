---
title: Neyman-Pearson Lemma
date: 2026-12-18
tags:
  - stats
  - bio
draft: false
---

When testing a simple null hypothesis against an alternative hypothesis, a likelihood ratio test gives you the highest "possible power".

(I inferred this as the most optimal statistic for accepting/rejecting a null hypothesis, given two prob distributions and data X.)

Likelihood ratio:

```
Λ(x) = f1(x) / f2(x)

f1 → alt hyp. P.D.
f2 → null hyp. P.D.
```

For a constant k:

- Reject null hyp. if Λ(x) > k
- Randomize if Λ(x) = k
- Fail to reject if Λ(x) < k

Dug into this coz Claude Duet wrongly thought that we could apply this to justify the log likelihood ratio of mutant seq and wild type seq.

The reason it doesn't apply is that we're comparing the same prob. dist. (of the AI model's logits that we're testing) at two diff. data points, instead of 2 diff. prob. distributions.

```
P(mut | ctx) and P(wt | ctx)
```
