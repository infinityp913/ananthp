---
date: 2026-12-14
tags:
  - ai
  - bio
  - biotech
---
# What's ProteinGym
- It's an open-source benchmark that tests AI models on protein engineering. 
	- industry and academic gold standard on 
		- protein fitness
		- mutation effect prediction
- aggregates 250 [[Deep Mutational Scanning ]](DMS) assays
	- tests 1K-1M mutated proteins
		- normally, all the variants in a DMS assay come from a single "wild-type" protein
		- in ProteinGym, it's not a 1:1 ratio of DSM assay to wild type proteins. it's about 180-200+ wild type protiens for the 250 assays
			- why?: some clinically important proteins have been studied by diff labs or tested fro diff functions
- proteinGym focuses on amino acid [[Point Mutations]] (and some multi-mutants)
- What does a single DMS dataset contain: it contains a Variant table:
	- each row is a single mutated protein variant
	- columns
		- mutant - short hand label describing the mutations (A42V for a single substitution, A42V:G85D for a double mutant, or del42 / ins42A for indels)
		- mutated_sequence: complete amino acid asequence of mutated protein
		- DMS_score: numerical measurement of the thing thta was studied in the DMS experiment (such as binding affinity, enzyme activity, or cell growth rate)
		- DMS_score_bin: binary 1/0 for functional or broken
- <u>ProteinGym guarantees: higher the official, standardized label score, higher the fitness of the protein</u>, across all assays
					
# Task at hand:
- ProteinGym reproduction
	- pick a single DMS dataset (the variant table. + wild type sequence)
	- Use ESM2 650M to score each point mutation with mask-marginal => **==score = `log P(mut) − log P(wt)`==** 
		- this means that we find the marginal probabilities (technically the conditional probability conditioned on all the other points in teh amino acid sequence) of a specific point int he sequence being 2 specific amino acid (the mutated amino acid and the original amino acid)
		- that's what we get with 1 forward pass
		- we do L (that's the total lenght of the protein sequence = L amino acids) forward passes to find the 2 marginal probs at each point
	- `log P(mut) − log P(wt)` : if this score is close ot zero the mutation looks neutral/natural. if it's high negative then it could be harmful
	- If our scores are close to the DMS_scores from the labs, that's a success!
	- How do we measure closeness?
		- Spearman correlation between our scores and the measured fitness
	- side note: ESM2's context limit is 1022 (num of [[residues]] in a sequence)
  - We're focusing on single substitutions for now becuase that's the direct, assumption-free application of the per-position conditional probability from above.
  - I started off with the [this ProteinGym dataset ](https://huggingface.co/datasets/genbio-ai/ProteinGYM-DMS)on HuggingFace, which turned out to be GenBio's dataset for downstream supervised learning of protein seq -> DMS fitness score
  - I ended up using the official dataset from proteingym.org
  - I used HuggingFace to load the model (used AutoClassforMaskedLM and AutoTokenizer, learnt about [[Auto classes in HF]])
  - The ESM tokenizer is character based. So `tokenizer("MKT", return_tensors="pt")` converts each of "M", "K," and "T" into separate tensors (tensors, because return_tensors are set to PyTorch tensors ("pt")).

## Questions around this task
1. Does this task assume the score `log P(mut) − log P(wt)` is generalizable across all functional assays?