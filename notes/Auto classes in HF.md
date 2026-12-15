---
date: 2026-12-14
---

These are some generic classes in Hugging Face that read the config file in the Hugging Face repository from the name that's passed into this class and determine what specific class to be used. For example for my case, it was ESMforMaskedLM, then instantiates that exact class in the background. 

These are nice to write model-agnostic code. 