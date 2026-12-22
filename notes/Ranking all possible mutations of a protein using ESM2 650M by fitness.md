---
date: 2026-12-21
---


Building on my work in [[ProteinGym Reproduction with ESM2 650M]] I used ESM2 650M to build a look-up table (shape = L* 20 if L= seq_length of the protein) of the log probabilities of each position in a protein sequence across all 20 amino acids.

I then used that to score and rank all possible 20 mutations at each of the L positions using the score 
```
logP(mut) - logP(wt)
```

Heatmap of the TNKS2 protein mutation permutations. 57.12% were deleterious (score<0), 37.88% favorable (score>0) and 5% had no effect (score=0)

![[Pasted image 20261221163605.png]]

Here are the rankings for the TNKS2 protein:
![[Screenshot 2026-12-21 at 12.56.53 PM.png]]
