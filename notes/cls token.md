---
date: 2026-12-16
---

The CLS token is used in NLP generally at index 0 as a sponge for all semantics of the preceding sentence/paragraph. It is commonly used for stuff like semantic analysis or sentiment analysis. 
[CLS] token becomes a sponge for all semantics of the sentence/paragraph because of the way self-attention works in a transformer. 

In each successive layer of the self-attention block (MHA, multi-headed attention), each token progressively gets more meaning from all the other tokens (Value holds the token's meaning, Key holds a sort of index to what it may hold and Query is what the token is looking for). However, since CLS doesn't have any inherent meaning (it's probably ignored somehow in a hard-coded way), maybe it doesn't send out a Value. 

That way it doesn't send out any meaning but collects all meaning of all other tokens. 