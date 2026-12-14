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
			
			 some notes on point mutations 
-  point mutations are changes in a single nucleotide base or base pair in a DNA or RNA sequence through substitution, deletion, or insertion. 
	- side note:
		- nucleotide base (nb) = A/G/T/C
		- nucleoside = nb + 5-carbon sugar 
		- nucleotide = nucleoside + phophate group =  nb + 5-carbon sugar  + phosphate groyup
		- base pair = A-T pair or G-C pair
-  most point mutations have little to no effect although some alter how genes are regulated or how proteins function
 