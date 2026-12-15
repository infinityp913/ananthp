---
date: 2026-12-14
---

- It's an open-source benchmark that tests AI models on protein engineering. 
	- industry and academic gold standard on 
		- protein fitness
		- mutation effect prediction
- aggregates 250 Deep Mutational Scanning (DMS) assays
	- tests 1K-1M mutated proteins
		- normally, all the variants in a DMS assay come from a single "wild-type" protein
		- in ProteinGym, it's not a 1:1 ratio of DSM assay to wild type protiens. it's about 180-200+ wild type protiens for the 250 assays
			- why?: some clinically important proteins have been studied by diff labs or tested fro diff functions
- proteinGym focuses on amino acid [[Point Mutations]] (and some multi-mutants)
- What does a single DMS dataset contain: it contains a Variant table:
	- each row is a single mutated protein variant
	- columns
		- mutant - short hand label describing the mutations (A42V for a single substitution, A42V:G85D for a double mutant, or del42 / ins42A for indels)
		- mutated_sequence: complete amino acid asequence of mutated protein
		- DMS_score: numerical measurement of the thing thta was studied in the DMS experiment (such as binding affinity, enzyme activity, or cell growth rate)
		- DMS_score_bin: binary 1/0 for functional or broken
					
# Task at hand:
- ProteinGym reproduction
	- pick a single DMS dataset (the variant table. + wild type sequence)
	- Use ESM2 650M to score each point mutation with mask-marginal `log P(mut) − log P(wt)` 
	