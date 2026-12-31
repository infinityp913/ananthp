---
date: 2026-12-14
updated: 2026-12-31T11:06
tags:
  - ai
  - bio
  - biotech
---
I ran ESM2 650M on 2 DMS datasets (a yeast protein and a mouse protein) and had the model produce likelihood probs for each point mutated strain (mutated at exactly 1 position) and the wild type strain. 
By finding the likelihood prob a point mutated strain and the wild type strain I mean: the prob of the protein strain, masked at the exact point of mutation, to be a) the point mutated strain and b) the wild type strain.

The model's ProteinGym-equivalent fitness score is the difference `logP(mut) - logP(wt)` . I then calculated the Spearman correlation w/ the actual lab scores to see how close the model came to the actual scores.

 [[What's ProteinGym?]]
					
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
  - ESM2 being a Masked language Model uses the [[cls token]] at index 0.
  - P(sequence) is a learned proxy for the how plausible the the sequence is as a real, functional protein
  - we use P(mut_aa)/P(wt_aa) to find the mutant's relative likelihood ratio compared to the wild type
	  - why prob ratio instead of just the raw P(mut_aa)? because we want to isolate the effect of the mutation on the Prob distribution. 
	  - the assay spans multiple positions across the protein sequence. some poisitons might have high probs (the model is confident/the residue dominates in that specific position) while some positions have low probs (could be that model is not confident about that region and every residue is low prob)
	  - A mutation can get a low raw P(mut) just because it is in a low-probability region, even if it barely changes anything relative to the wild-type there.
	  - so thw two effects in play are: a) the effect of the mutatio b) the baseline prob of the positon. we want to isolate a)
  - We use log of the ratio so that the ratio was are in a stable space when dividing and multiplying (think, dividing and multiplying tiny/large floats vs subtracting/adding them)
  - We use Spearman instead of Pearson because S captures monotonic relationships while P is high only if the two probs are linear with each other. 
	  - We want to measure the former since linearity is not expected between the AI model's calculated scores and the assay's DMS scores. all we want to measure is "does higher score → higher fitness". a non-linear but consistent predictor is a success
	  - Read [[Spearman vs Pearson]].

Code mechanics:
- Cache the log probabilities across the vocab for each piosition in the sequence by:
	- iterating through the seq
	- masking the amino acid at pos i with the mask_token
	- doing an ESM2 forward pass on the masked sequence and saving this as pos: log_probs in a dictionary
- While tracking pos, remember that it's a 1-based index since the tokenizer adds a cls token at the beginning and an eos token at the end

# Final scoring plot for the CUE1 Yeast Protein:
![[Pasted image 20261219195055.png]]
- The Good: The very negative scores of ESM2 line up with the negative scores from the lab; These are the proteins that ESM2 was very surprised by, protein language models (pLMs) are great at detecting harmful/unnatural mutations.
- The Bad: ESM2 (and I'd assume a lot of other pLMs) struggle to finely rank the near neutral protein (-5 to +2 on X axis). The corresponding lab scores vary widely (-2 to +1.5 on Y axis)

## Questions around this task
1. Does this task assume the score `log P(mut) − log P(wt)` is generalizable across the fitness scores of all functional assays?