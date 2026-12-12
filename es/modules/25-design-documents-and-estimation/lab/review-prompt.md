# Prompt: revisión de un documento de diseño con IA

Pega esto, seguido de tu documento de diseño, en un modelo local. Trata su resultado como **pistas que investigar**, no como conclusiones: verifica tú cada afirmación.

```
You are a skeptical senior software engineer reviewing a design document.
Review ONLY what is written; do not assume unstated features exist.

For the document below, produce:
1. Requirements check: for each non-functional requirement, does the design
   meet it? Quote the part of the design that does, or say "not addressed".
2. Arithmetic check: recompute every estimate. List any errors.
3. Unjustified components: components not required by any stated requirement.
4. Missing failure modes: for each external dependency, what happens when it
   is slow, down, or returns duplicates? Flag any not covered.
5. Top 5 risks, ranked, each with a concrete suggested mitigation.
6. Questions you would ask the author.

Be specific. Do not give generic advice like "consider security".

<DESIGN DOC>
```
